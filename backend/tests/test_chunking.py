from rag.text import chunk_text


def test_short_text_is_one_chunk():
    assert chunk_text("One short paragraph.") == ["One short paragraph."]


def test_empty_text_gives_no_chunks():
    assert chunk_text("  \n\n  ") == []


def test_long_text_is_split_with_overlap():
    text = " ".join(f"tok{n}" for n in range(400))
    chunks = chunk_text(text, size=500, overlap=100)
    assert len(chunks) > 1
    assert all(len(c) < 800 for c in chunks)
    first_word_of_second = chunks[1].split()[0]
    assert first_word_of_second in chunks[0][-150:]
