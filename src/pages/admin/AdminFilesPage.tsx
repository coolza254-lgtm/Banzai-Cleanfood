import { useEffect, useState } from 'react';
import {
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { api } from '../../lib/api';
import type { ShopFileCategory, ShopFileRecord } from '../../types';

const FILE_CATEGORIES: Array<{ key: ShopFileCategory; label: string }> = [
  { key: 'RECEIPT', label: 'บิล / ใบเสร็จซื้อวัตถุดิบ' },
  { key: 'MENU_MEDIA', label: 'รูปเมนู / ป้ายโปร / ไฟล์เมนู' },
  { key: 'DOCUMENT', label: 'เอกสารร้าน / สูตรอาหาร / สัญญา' },
  { key: 'OTHER', label: 'ไฟล์อื่นๆ' },
];

const CATEGORY_LABEL_MAP: Record<ShopFileCategory, string> = {
  RECEIPT: 'บิลซื้อวัตถุดิบ',
  MENU_MEDIA: 'รูปเมนู / โปรโมชัน',
  DOCUMENT: 'เอกสาร / สูตรอาหาร',
  OTHER: 'อื่นๆ',
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminFilesPage() {
  const [files, setFiles] = useState<ShopFileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState<'ALL' | ShopFileCategory>('ALL');
  const [search, setSearch] = useState('');

  // Upload form
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ShopFileCategory>('RECEIPT');
  const [note, setNote] = useState('');
  const [uploading, setUploading] = useState(false);

  const [previewFile, setPreviewFile] = useState<ShopFileRecord | null>(null);
  const [toast, setToast] = useState('');

  const loadFiles = (cat = filterCat, q = search) => {
    setLoading(true);
    api
      .getFiles(cat, q)
      .then(setFiles)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterCat]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2300);
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', selectedFile);
      form.append('title', title.trim() || selectedFile.name);
      form.append('category', category);
      form.append('note', note.trim());
      await api.uploadFile(form);
      setSelectedFile(null);
      setTitle('');
      setNote('');
      const inputEl = document.getElementById('vault-file-input') as HTMLInputElement | null;
      if (inputEl) inputEl.value = '';
      showToast('อัปโหลดไฟล์เก็บเข้าคลังร้านเรียบร้อย');
      loadFiles();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'อัปโหลดไม่สำเร็จ');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (f: ShopFileRecord) => {
    if (!confirm(`ลบไฟล์ "${f.title}" ออกจากคลังใช่ไหม?`)) return;
    await api.deleteFile(f.id);
    setFiles((prev) => prev.filter((item) => item.id !== f.id));
    showToast(`ลบ "${f.title}" แล้ว`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadFiles(filterCat, search);
  };

  const isImage = (mime: string) => mime.startsWith('image/');
  const isPdf = (mime: string) => mime === 'application/pdf';

  return (
    <AdminLayout
      title="คลังเก็บไฟล์ของร้าน (Shop File Vault)"
      subtitle="เก็บรูปบิลตลาด/แม็คโคร รูปเมนู ป้ายโปรโมชัน สูตรอาหาร และเอกสารสำคัญของร้านไว้ที่เดียวบน Cloudflare R2"
    >
      {toast && <div className="toast-bar">{toast}</div>}

      <div className="stack">
        {/* Upload Form */}
        <form onSubmit={handleUpload} className="card stack">
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            อัปโหลดไฟล์ใหม่เข้าคลังร้าน
          </h2>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="vault-file-input">เลือกไฟล์ (รูปภาพ, PDF, Excel, Word — ไม่เกิน 15 MB)</label>
              <label
                htmlFor="vault-file-input"
                className="btn btn-secondary btn-block"
                style={{ borderStyle: 'dashed', justifyContent: 'flex-start' }}
              >
                <Upload size={17} />{' '}
                {selectedFile
                  ? `${selectedFile.name} (${formatBytes(selectedFile.size)})`
                  : 'แตะเพื่อถ่ายรูปหรือเลือกไฟล์จากเครื่อง'}
              </label>
              <input
                id="vault-file-input"
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setSelectedFile(file);
                  if (file && !title) {
                    setTitle(file.name.replace(/\.[^/.]+$/, ''));
                  }
                }}
                style={{ display: 'none' }}
              />
            </div>

            <div className="field">
              <label htmlFor="vault-category">หมวดหมู่ไฟล์</label>
              <select
                id="vault-category"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value as ShopFileCategory)}
              >
                {FILE_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="vault-title">ชื่อเรียกไฟล์ (ให้ค้นหาง่าย)</label>
              <input
                id="vault-title"
                className="input"
                placeholder="เช่น บิลแม็คโคร 25 ธ.ค., โลโก้ร้าน, สัญญา Grab"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="vault-note">โน้ตสั้นๆ (ถ้ามี)</label>
              <input
                id="vault-note"
                className="input"
                placeholder="เช่น ซื้ออกไก่ 5 กก. + แซลมอน"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>

          <div>
            <button
              id="upload-vault-btn"
              type="submit"
              className="btn btn-primary"
              disabled={!selectedFile || uploading}
            >
              <Upload size={17} /> {uploading ? 'กำลังอัปโหลด...' : 'บันทึกเข้าคลังไฟล์'}
            </button>
          </div>
        </form>

        {/* Filter & Search */}
        <div className="row-between">
          <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              className={`chip ${filterCat === 'ALL' ? 'active' : ''}`}
              onClick={() => setFilterCat('ALL')}
            >
              ทั้งหมด
            </button>
            {FILE_CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                className={`chip ${filterCat === c.key ? 'active' : ''}`}
                onClick={() => setFilterCat(c.key)}
              >
                {CATEGORY_LABEL_MAP[c.key]}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearchSubmit} className="row" style={{ gap: 6 }}>
            <input
              id="vault-search-input"
              className="input"
              style={{ minHeight: 40, width: 220 }}
              placeholder="ค้นหาชื่อไฟล์หรือโน้ต..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary btn-sm">
              <Search size={15} /> ค้นหา
            </button>
          </form>
        </div>

        {/* File List */}
        {loading ? (
          <div className="card">กำลังโหลดรายการไฟล์...</div>
        ) : files.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--ink-muted)' }}>
            ยังไม่มีไฟล์ในหมวดนี้ — อัปโหลดบิล รูปเมนู หรือเอกสารสำคัญไว้ด้านบนได้เลยครับ
          </div>
        ) : (
          <div className="grid-3">
            {files.map((f) => (
              <article key={f.id} className="card stack" style={{ gap: 10, padding: 14 }}>
                <div
                  style={{
                    height: 138,
                    borderRadius: 12,
                    background: 'var(--surface-warm)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  {isImage(f.mime_type) ? (
                    <img
                      src={`/api/files/${f.id}/download`}
                      alt={f.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{ textAlign: 'center', color: 'var(--green-700)' }}>
                      <FileText size={38} />
                      <div style={{ fontSize: '0.76rem', marginTop: 4 }}>
                        {isPdf(f.mime_type) ? 'เอกสาร PDF' : f.file_name.split('.').pop()?.toUpperCase()}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <span className="tag tag-pink">{CATEGORY_LABEL_MAP[f.category]}</span>
                  <h3 style={{ fontSize: '1rem', marginTop: 6, lineHeight: 1.35 }}>{f.title}</h3>
                  {f.note && (
                    <p style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                      {f.note}
                    </p>
                  )}
                  <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                    {f.file_name} • {formatBytes(f.file_size)}
                  </div>
                </div>

                <div className="row" style={{ gap: 6, marginTop: 'auto' }}>
                  {(isImage(f.mime_type) || isPdf(f.mime_type)) && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPreviewFile(f)}
                    >
                      <Eye size={14} /> ดูไฟล์
                    </button>
                  )}
                  <a
                    href={`/api/files/${f.id}/download?mode=attachment`}
                    className="btn btn-primary btn-sm"
                  >
                    <Download size={14} /> โหลด
                  </a>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(f)}
                    style={{ marginLeft: 'auto' }}
                    aria-label="ลบไฟล์"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {previewFile && (
        <div className="modal-backdrop" onClick={() => setPreviewFile(null)}>
          <div className="modal-sheet" style={{ maxWidth: 780 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="row">
                {isImage(previewFile.mime_type) ? <ImageIcon size={18} /> : <FileText size={18} />}
                <strong>{previewFile.title}</strong>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setPreviewFile(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body" style={{ alignItems: 'center' }}>
              {isImage(previewFile.mime_type) ? (
                <img
                  src={`/api/files/${previewFile.id}/download`}
                  alt={previewFile.title}
                  style={{ maxHeight: '70dvh', borderRadius: 12 }}
                />
              ) : (
                <iframe
                  src={`/api/files/${previewFile.id}/download`}
                  title={previewFile.title}
                  style={{ width: '100%', height: '70dvh', border: 'none', borderRadius: 10 }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
