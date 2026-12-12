import { useState } from 'react';
import { CloseIcon, CloudSyncIcon, RotateIcon } from './Icons';

function generateRandomCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `qz-${num}`;
}

export default function SyncCodeModal({ currentCode, onSaveCode, onClose }) {
  const [inputCode, setInputCode] = useState(currentCode || '');
  const [copied, setCopied] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = inputCode.trim().toLowerCase();
    if (!cleaned) return;
    onSaveCode(cleaned);
    onClose();
  };

  const handleCopy = async () => {
    if (!inputCode.trim()) return;
    try {
      await navigator.clipboard.writeText(inputCode.trim().toLowerCase());
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div
      className="import-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-modal-title"
    >
      <div className="card auth-modal">
        <div className="import-modal-head">
          <h2 id="sync-modal-title" className="auth-modal-title">
            <CloudSyncIcon size={20} /> Đồng bộ tiến độ giữa các thiết bị
          </h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Đóng hộp thoại đồng bộ"
            onClick={onClose}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <p className="setup-desc">
          Nhập 1 mã đồng bộ ngắn (ví dụ: <strong>an123</strong> hoặc <strong>qz-4829</strong>) mà không cần tạo tài khoản. Nhập cùng mã này trên điện thoại để tiếp tục tiến độ từ máy tính.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="sync-code-input">Mã đồng bộ của bạn</label>
            <div className="sync-code-input-row">
              <input
                id="sync-code-input"
                type="text"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder="Ví dụ: an123 hoặc qz-4829"
                autoFocus
              />
              <button
                type="button"
                className="btn btn-ghost"
                title="Tạo mã ngẫu nhiên"
                onClick={() => setInputCode(generateRandomCode())}
              >
                <RotateIcon size={15} />
                Tạo mã
              </button>
            </div>
          </div>

          <div className="sync-modal-actions">
            {currentCode && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  onSaveCode('');
                  onClose();
                }}
              >
                Tắt đồng bộ
              </button>
            )}

            {inputCode.trim() && (
              <button type="button" className="btn" onClick={handleCopy}>
                {copied ? 'Đã chép mã!' : 'Chép mã'}
              </button>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={!inputCode.trim()}
            >
              Áp dụng &amp; Đồng bộ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
