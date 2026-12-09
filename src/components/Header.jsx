export default function Header({ mode, onModeChange }) {
  const isLearn = mode === 'learn';

  return (
    <header>
      <h1>Ôn tập PMG201c</h1>
      <nav aria-label="Chế độ ôn tập">
        <button
          type="button"
          id="flash"
          aria-pressed={!isLearn}
          onClick={() => onModeChange('flash')}
        >
          Thẻ ghi nhớ
        </button>
        <button
          type="button"
          id="learn"
          aria-pressed={isLearn}
          onClick={() => onModeChange('learn')}
        >
          Chế độ học
        </button>
      </nav>
    </header>
  );
}
