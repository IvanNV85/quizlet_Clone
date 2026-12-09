# Ôn tập PMG201c (Quizlet Clone)

Ứng dụng web ôn tập trắc nghiệm và thẻ ghi nhớ cho môn **PMG201c**, được xây dựng bằng **React** và **Vite** với giao diện tối giản, hỗ trợ bàn phím và khả năng mở rộng thành nhiều bộ học phần.

## Tính năng hiện có

- **Thẻ ghi nhớ (Flashcards):** Lật thẻ xem đáp án, giải thích, ghi chú, tài liệu đối chiếu và nguồn câu hỏi.
- **Chế độ học (Learn):**
  - Tùy chọn trộn thứ tự câu hỏi và trộn vị trí đáp án.
  - Hỗ trợ câu hỏi 1 đáp án (radio) và nhiều đáp án (checkbox).
  - Tự động chấm điểm, tô màu đúng/sai và tự chuyển câu tiếp theo khi trả lời đúng.
  - Theo dõi tiến độ và cho phép **Làm lại các câu sai** sau khi hoàn thành vòng học.
- **Hỗ trợ sơ đồ trực quan:** Hiển thị 7 hình ảnh sơ đồ/bảng số liệu đi kèm câu hỏi.
- **Điều hướng nhanh & phím tắt:**
  - Dropdown nhảy tới bất kỳ câu nào trong danh sách.
  - `←` / `→`: Chuyển câu trước / câu tiếp theo.
  - `↑` / `↓`: Lật thẻ khi ở chế độ Thẻ ghi nhớ.

## Công nghệ sử dụng

- **React 19** (`react`, `react-dom`)
- **Vite 6** (`vite`, `@vitejs/plugin-react`)
- **CSS thuần** với CSS Variables và Responsive Grid/Flexbox

## Cấu trúc thư mục

```text
quizletClone/
├── index.html                  # Entry HTML cho Vite
├── package.json                # Dependencies và npm scripts
├── vite.config.js              # Cấu hình Vite
├── public/
│   └── assets/
│       └── diagrams/           # 7 hình ảnh PNG sơ đồ/bảng số liệu
└── src/
    ├── main.jsx                # Điểm khởi chạy React
    ├── App.jsx                 # Quản lý state phiên học, điều hướng và phím tắt
    ├── styles/
    │   └── global.css          # Stylesheet toàn cục và responsive layout
    ├── data/
    │   └── bank.json           # Ngân hàng 277 câu hỏi PMG201c
    ├── utils/
    │   └── quiz.js             # Hàm trộn mảng (Fisher-Yates) và kiểm tra đáp án
    └── components/
        ├── Header.jsx          # Tiêu đề và chuyển đổi chế độ học
        ├── SetupCard.jsx       # Màn hình tùy chọn trước khi bắt đầu học
        ├── ProgressBar.jsx     # Chọn nhanh câu hỏi, thống kê và thanh tiến độ
        ├── QuestionCard.jsx    # Nội dung câu hỏi, sơ đồ, đáp án, phản hồi, giải thích
        └── Controls.jsx        # Nút điều hướng và gợi ý phím tắt
```

## Cấu trúc dữ liệu câu hỏi (`src/data/bank.json`)

Mỗi phần tử trong mảng JSON có định dạng:

```json
{
  "q": "Nội dung câu hỏi",
  "o": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
  "a": [0],
  "source": ["PDF PMG201c · trang 1"],
  "explanation": "Giải thích chi tiết đáp án",
  "note": "Ghi chú thêm (tùy chọn)",
  "link": "https://... (tùy chọn)",
  "diagram": "assets/diagrams/diagram-1.png (tùy chọn)"
}
```

## Cài đặt và chạy dự án

Yêu cầu: **Node.js >= 18**.

```bash
# Cài đặt dependencies
npm install

# Chạy môi trường phát triển (dev server)
npm run dev

# Build bản production vào thư mục dist/
npm run build

# Xem trước bản production
npm run preview
```
