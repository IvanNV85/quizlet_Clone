import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { CloseIcon } from './Icons';

export default function AuthModal({ onClose }) {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!supabase) return;
    setError('');
    setMessage('');
    setLoading(true);

    try {
      if (mode === 'signin') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
        onClose();
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (signUpErr) throw signUpErr;
        if (data?.session) {
          onClose();
        } else {
          setMessage('Đã gửi email xác nhận. Vui lòng kiểm tra hộp thư của bạn.');
        }
      }
    } catch (err) {
      setError(err?.message || 'Đăng nhập thất bại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="import-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="card auth-modal">
        <div className="import-modal-head">
          <h2 id="auth-modal-title" className="auth-modal-title">
            {mode === 'signin' ? 'Đăng nhập Quizzle' : 'Tạo tài khoản Quizzle'}
          </h2>
          <button
            type="button"
            className="icon-btn"
            aria-label="Đóng hộp thoại đăng nhập"
            onClick={onClose}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <p className="setup-desc">
          Đăng nhập để đồng bộ bộ học phần và tiến độ học giữa điện thoại và máy tính.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@example.com"
              autoFocus
            />
          </div>

          <div className="form-field">
            <label htmlFor="auth-password">Mật khẩu</label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
            />
          </div>

          {error && (
            <p className="feedback error" role="alert">
              {error}
            </p>
          )}

          {message && (
            <p className="feedback" role="status">
              {message}
            </p>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading
              ? 'Đang xử lý...'
              : mode === 'signin'
                ? 'Đăng nhập'
                : 'Đăng ký'}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'signin' ? (
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => {
                setMode('signup');
                setError('');
                setMessage('');
              }}
            >
              Chưa có tài khoản? Đăng ký ngay
            </button>
          ) : (
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => {
                setMode('signin');
                setError('');
                setMessage('');
              }}
            >
              Đã có tài khoản? Đăng nhập
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
