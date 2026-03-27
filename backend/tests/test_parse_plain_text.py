"""Tests for _parse_plain_text method in GenerationService."""

import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from app.application.generation_service import GenerationService


class MockAssembler:
    pass


class MockDispatcher:
    pass


class MockProcessor:
    def process(self, content, platform):
        return content


class MockScorer:
    def score(self, content, platform):
        return None


def create_service():
    """Create a GenerationService instance for testing."""
    return GenerationService(
        prompt_assembler=MockAssembler(),
        dispatcher=MockDispatcher(),
        post_processor=MockProcessor(),
        scorer=MockScorer(),
    )


def test_parse_complete_output():
    """Test parsing a complete LLM output."""
    service = create_service()
    
    raw = """标题：【5个方法让你月瘦10斤】

正文：
姐妹们！今天必须跟你们分享这个快速瘦身方法
我已经坚持了1个月，效果真的超级明显

首先调整饮食结构
其次要配合适量运动
最后保持良好作息

标签：减肥，瘦身，健身，健康

行动引导：你们还想看什么内容？评论区告诉我！"""
    
    result = service._parse_plain_text(raw)
    
    assert result["title"] == "5个方法让你月瘦10斤", f"Expected '5个方法让你月瘦10斤', got '{result['title']}'"
    assert "姐妹们" in result["body"], f"Body should contain '姐妹们', got '{result['body']}'"
    assert "减肥" in result["tags"], f"Tags should contain '减肥', got '{result['tags']}'"
    assert "评论区" in result["cta"], f"CTA should contain '评论区', got '{result['cta']}'"
    
    print("✅ test_parse_complete_output PASSED")


def test_parse_title_without_brackets():
    """Test parsing title without 【】 brackets."""
    service = create_service()
    
    raw = """标题：这是一个测试标题

正文：
正文内容
"""
    
    result = service._parse_plain_text(raw)
    
    assert result["title"] == "这是一个测试标题", f"Expected '这是一个测试标题', got '{result['title']}'"
    
    print("✅ test_parse_title_without_brackets PASSED")


def test_parse_partial_output_title_only():
    """Test parsing partial output with only title."""
    service = create_service()
    
    raw = """标题：【这是"""
    
    result = service._parse_plain_text(raw)
    
    assert result["title"] == "这是", f"Expected '这是', got '{result['title']}'"
    assert result["body"] == ""
    assert result["tags"] == ""
    assert result["cta"] == ""
    
    print("✅ test_parse_partial_output_title_only PASSED")


def test_parse_partial_output_body():
    """Test parsing partial output with title and body."""
    service = create_service()
    
    raw = """标题：【测试标题】

正文：
这是正文的第一行
这是正文的第"""
    
    result = service._parse_plain_text(raw)
    
    assert result["title"] == "测试标题"
    assert "这是正文的第一行" in result["body"]
    
    print("✅ test_parse_partial_output_body PASSED")


def test_parse_with_tags_only():
    """Test parsing with tags only (no CTA)."""
    service = create_service()
    
    raw = """标题：【测试】

正文：
内容

标签：标签1，标签2，标签3"""
    
    result = service._parse_plain_text(raw)
    
    assert result["title"] == "测试"
    assert "内容" in result["body"]
    assert "标签1" in result["tags"]
    assert result["cta"] == ""
    
    print("✅ test_parse_with_tags_only PASSED")


def test_parse_empty_input():
    """Test parsing empty input."""
    service = create_service()
    
    raw = ""
    
    result = service._parse_plain_text(raw)
    
    assert result["title"] == ""
    assert result["body"] == ""
    assert result["tags"] == ""
    assert result["cta"] == ""
    
    print("✅ test_parse_empty_input PASSED")


def test_parse_with_different_delimiters():
    """Test parsing with different tag delimiters."""
    service = create_service()
    
    raw = """标题：【测试】

正文：
内容

标签：标签一、标签二、标签三

行动引导：点击这里"""
    
    result = service._parse_plain_text(raw)
    
    assert "标签一" in result["tags"]
    assert "标签二" in result["tags"]
    assert "标签三" in result["tags"]
    assert "点击这里" in result["cta"]
    
    print("✅ test_parse_with_different_delimiters PASSED")


def test_extract_delta():
    """Test _extract_delta method."""
    service = create_service()
    
    # Normal case
    old = "Hello"
    new = "Hello World"
    delta = service._extract_delta(old, new)
    assert delta == " World", f"Expected ' World', got '{delta}'"
    
    # New text doesn't start with old
    old = "abc"
    new = "xyz abc"
    delta = service._extract_delta(old, new)
    assert delta == "xyz abc", f"Expected 'xyz abc', got '{delta}'"
    
    # Same text
    old = "Hello"
    new = "Hello"
    delta = service._extract_delta(old, new)
    assert delta == "", f"Expected '', got '{delta}'"
    
    print("✅ test_extract_delta PASSED")


def run_all_tests():
    """Run all tests."""
    print("=" * 50)
    print("Running _parse_plain_text tests...")
    print("=" * 50)
    
    try:
        test_parse_complete_output()
        test_parse_title_without_brackets()
        test_parse_partial_output_title_only()
        test_parse_partial_output_body()
        test_parse_with_tags_only()
        test_parse_empty_input()
        test_parse_with_different_delimiters()
        test_extract_delta()
        
        print("=" * 50)
        print("🎉 All tests PASSED!")
        print("=" * 50)
        return True
    except AssertionError as e:
        print(f"❌ Test FAILED: {e}")
        return False
    except Exception as e:
        print(f"❌ Test ERROR: {e}")
        import traceback
        traceback.print_exc()
        return False


if __name__ == "__main__":
    success = run_all_tests()
    sys.exit(0 if success else 1)
