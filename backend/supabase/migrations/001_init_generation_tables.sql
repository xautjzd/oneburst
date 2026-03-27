-- Migration: 001_init_generation_tables
-- Description: Initial schema for content generation history

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Tables ──────────────────────────────────────────────────────────────────

-- Main generation record
CREATE TABLE generation_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    topic TEXT NOT NULL,
    goal TEXT NOT NULL,
    platforms TEXT[] NOT NULL,
    audience TEXT DEFAULT '',
    selling_points TEXT[] DEFAULT '{}',
    llm_model TEXT,
    reference_text TEXT,
    analysis_strength TEXT DEFAULT 'medium',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Generated contents (platform × version combinations)
CREATE TABLE generation_contents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    record_id UUID NOT NULL REFERENCES generation_records(id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    version TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    tags TEXT[] DEFAULT '{}',
    cta TEXT DEFAULT '',
    model_used TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(record_id, platform, version)
);

-- Quality scores
CREATE TABLE quality_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    content_id UUID NOT NULL UNIQUE REFERENCES generation_contents(id) ON DELETE CASCADE,
    total INTEGER NOT NULL DEFAULT 0,
    grade TEXT NOT NULL DEFAULT 'C'
);

-- Score dimensions
CREATE TABLE score_dimensions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    score_id UUID NOT NULL REFERENCES quality_scores(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    label TEXT NOT NULL,
    weight REAL NOT NULL DEFAULT 0,
    score INTEGER NOT NULL DEFAULT 0,
    suggestions TEXT[] DEFAULT '{}'
);

-- ── Indexes ─────────────────────────────────────────────────────────────────

CREATE INDEX idx_records_created_at ON generation_records(created_at DESC);
CREATE INDEX idx_records_topic ON generation_records USING gin(to_tsvector('simple', topic));
CREATE INDEX idx_contents_record_id ON generation_contents(record_id);
CREATE INDEX idx_scores_content_id ON quality_scores(content_id);
CREATE INDEX idx_dimensions_score_id ON score_dimensions(score_id);

-- ── Row Level Security ───────────────────────────────────────────────────────

ALTER TABLE generation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE generation_contents ENABLE ROW LEVEL SECURITY;
ALTER TABLE quality_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE score_dimensions ENABLE ROW LEVEL SECURITY;

-- For MVP: allow all operations (expand later for multi-user)
CREATE POLICY "Allow all for authenticated users" ON generation_records
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all for authenticated users" ON generation_contents
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all for authenticated users" ON quality_scores
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all for authenticated users" ON score_dimensions
    FOR ALL USING (true) WITH CHECK (true);

-- ── Functions ───────────────────────────────────────────────────────────────

-- Function to save a complete generation record with all related data
CREATE OR REPLACE FUNCTION save_generation_record(
    p_topic TEXT,
    p_goal TEXT,
    p_platforms TEXT[],
    p_audience TEXT,
    p_selling_points TEXT[],
    p_llm_model TEXT,
    p_reference_text TEXT,
    p_analysis_strength TEXT,
    p_contents JSONB
) RETURNS UUID AS $$
DECLARE
    v_record_id UUID;
    v_content JSONB;
    v_content_id UUID;
    v_score_id UUID;
    v_dimension JSONB;
BEGIN
    -- Insert main record
    INSERT INTO generation_records (topic, goal, platforms, audience, selling_points, llm_model, reference_text, analysis_strength)
    VALUES (p_topic, p_goal, p_platforms, p_audience, p_selling_points, p_llm_model, p_reference_text, p_analysis_strength)
    RETURNING id INTO v_record_id;

    -- Insert each content
    FOR v_content IN SELECT * FROM jsonb_array_elements(p_contents)
    LOOP
        INSERT INTO generation_contents (record_id, platform, version, title, body, tags, cta, model_used)
        VALUES (
            v_record_id,
            v_content->>'platform',
            v_content->>'version',
            v_content->>'title',
            v_content->>'body',
            (v_content->>'tags')::TEXT[],
            v_content->>'cta',
            v_content->>'model_used'
        )
        RETURNING id INTO v_content_id;

        -- Insert score if present
        IF v_content->>'score' IS NOT NULL THEN
            INSERT INTO quality_scores (content_id, total, grade)
            VALUES (v_content_id, (v_content->'score'->>'total')::INTEGER, v_content->'score'->>'grade')
            RETURNING id INTO v_score_id;

            -- Insert dimensions
            FOR v_dimension IN SELECT * FROM jsonb_array_elements(v_content->'score'->'dimensions')
            LOOP
                INSERT INTO score_dimensions (score_id, name, label, weight, score, suggestions)
                VALUES (
                    v_score_id,
                    v_dimension->>'name',
                    v_dimension->>'label',
                    (v_dimension->>'weight')::REAL,
                    (v_dimension->>'score')::INTEGER,
                    COALESCE((v_dimension->>'suggestions')::TEXT[], '{}')
                );
            END LOOP;
        END IF;
    END LOOP;

    RETURN v_record_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get history with full details
CREATE OR REPLACE FUNCTION get_history_detail(p_record_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_result JSONB;
BEGIN
    SELECT jsonb_build_object(
        'id', r.id,
        'topic', r.topic,
        'goal', r.goal,
        'platforms', r.platforms,
        'audience', r.audience,
        'selling_points', r.selling_points,
        'llm_model', r.llm_model,
        'analysis_strength', r.analysis_strength,
        'created_at', r.created_at,
        'contents', (
            SELECT jsonb_agg(jsonb_build_object(
                'id', c.id,
                'platform', c.platform,
                'version', c.version,
                'title', c.title,
                'body', c.body,
                'tags', c.tags,
                'cta', c.cta,
                'model_used', c.model_used,
                'score', (
                    SELECT jsonb_build_object(
                        'id', qs.id,
                        'total', qs.total,
                        'grade', qs.grade,
                        'dimensions', (
                            SELECT jsonb_agg(jsonb_build_object(
                                'name', sd.name,
                                'label', sd.label,
                                'weight', sd.weight,
                                'score', sd.score,
                                'suggestions', sd.suggestions
                            ))
                            FROM score_dimensions sd WHERE sd.score_id = qs.id
                        )
                    )
                    FROM quality_scores qs WHERE qs.content_id = c.id
                )
            ))
            FROM generation_contents c WHERE c.record_id = r.id
        )
    )
    INTO v_result
    FROM generation_records r
    WHERE r.id = p_record_id;

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
