-- =====================================================
-- اختياري / لسه Placeholder: قاعدة معرفة الشات بوت (RAG)
-- محتاج extension اسمها pgvector على السيرفر
-- =====================================================
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS kb_chunks (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_type VARCHAR(20) NOT NULL CHECK (source_type IN ('trip', 'hotel', 'company')),
  source_id   INTEGER,                 -- trips.id / hotels.id (NULL للـ company)
  content     TEXT NOT NULL,
  embedding   vector(1536),            -- غيّر الرقم حسب موديل الـ embedding
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_kb_source ON kb_chunks(source_type, source_id);
