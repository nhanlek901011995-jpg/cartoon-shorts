# HƯỚNG DẪN ĐỊNH DẠNG KỊCH BẢN CHO GEMINI 3.8 FLASH TTS (Gemini Speech Emotional Director Guide)

> **Standard Authority:** Canonical guide and execution protocol for formatting narration scripts (`ScriptTTS.txt` → `ScriptTTS_Gemini_Emotional.txt`) for **Gemini 3.8 Flash TTS** / Google AI Studio TTS.
> **Scope:** All channels and `cartoon-shorts/` projects.

Khi viết hoặc chỉnh sửa kịch bản lồng tiếng (voice-over), hãy tuân thủ nghiêm ngặt các quy tắc định dạng sau để tương thích với hệ thống Gemini TTS:

---

## 1. CẤM DÙNG THẺ CẢM XÚC VÀ NGẮT NGHỈ TỰ CHẾ
- **TUYỆT ĐỐI KHÔNG** chèn các thẻ tính từ chỉ thái độ hoặc hành động ngắt nghỉ vào trong văn bản (ví dụ: `<curious>`, `<excited>`, `<deadpan>`, `<warmly>`, `<short pause>`, `<pause>`, `<long pause>`, `[excited]`, `[deadpan]`, `[whispering]`, `[sarcastically]`).
- **Lý do:** Gemini TTS sẽ đọc thành tiếng các thẻ không nằm trong từ điển chính thức của nó.

## 2. CÁCH ĐIỀU KHIỂN NHỊP ĐỘ VÀ NHẤN MẠNH
Thay thế hoàn toàn các thẻ `<short pause>` và chỉ dẫn nhấn giọng bằng quy tắc dấu câu tự nhiên:
- **Ngắt nghỉ ngắn (~0.5s):** Dùng dấu ba chấm (`...`) hoặc dấu gạch ngang dài (`—`).
- **Ngắt đoạn chuyển ý (0.8s – 1s):** Xuống dòng tách thành đoạn mới (cách 1 dòng trống).
- **Nhấn mạnh từ khóa quan trọng:** Viết **IN HOA** từ đó (ví dụ: `"sending a camera crew to thirty stadiums DEFINITELY wasn't"`).
- **Tạo ngữ điệu cao trào / cảm thán:** Sử dụng dấu chấm than (`!`) hoặc dấu hỏi chấm (`?`) đúng chỗ.

## 3. DANH SÁCH VOCAL BURSTS HỢP LỆ (CHỈ DÙNG 13 THẺ NÀY)
Chỉ được phép chèn các thẻ tiếng động phi ngôn ngữ nằm trong danh sách hỗ trợ chính thức của Gemini 3.8 Flash TTS (tối đa 2–4 thẻ cho mỗi kịch bản ngắn để tránh lạm dụng):
- `<argh>` (bực bội), `<breath>` (lấy hơi), `<cackle>` (cười khoái trá), `<cheer>` (reo hò), `<chuckle>` (cười khúc khích), `<cough>` (hắng giọng), `<cry>` (nức nở), `<gasp>` (ngạc nhiên/sốc), `<groan>` (than phiền), `<laugh>` (cười), `<pant>` (thở hổn hển), `<sigh>` (thở dài), `<yawn>` (ngáp).
- **CẤM** tự bịa thêm bất kỳ thẻ `<...>` nào ngoài 13 thẻ trên.
- **Ví dụ đúng:** `<gasp> That's a great idea! <laugh>`

## 4. QUY TẮC SỐ ĐẾM VÀ KÝ HIỆU
- Viết toàn bộ số đếm, năm, hoặc ký hiệu thành chữ tiếng Anh đầy đủ để AI phát âm chuẩn xác nhất (ví dụ: viết `"one hundred twenty"` thay vì `"120"`, viết `"thirty"` thay vì `"30"`).

---

## 5. Execution Protocol & Verification Checklist
1. **Ingest `ScriptTTS.txt`** from the project directory.
2. **Format `ScriptTTS_Gemini_Emotional.txt`** (UTF-8 without BOM):
   - Zero `[...]` square-bracket tags and zero invented `<...>` tags (`<curious>`, `<excited>`, `<deadpan>`, `<warmly>`, `<short pause>`, `<pause>`, `<long pause>`, `<deep breath>`).
   - Only the 13 official vocal burst tags (`<argh>`, `<breath>`, `<cackle>`, `<cheer>`, `<chuckle>`, `<cough>`, `<cry>`, `<gasp>`, `<groan>`, `<laugh>`, `<pant>`, `<sigh>`, `<yawn>`), max 2–4 per short.
   - Use `...`, `—`, blank lines, ALL CAPS emphasis, `!`/`?`, and spelled-out numbers.
   - Maintain **100% word-for-word parity** with `ScriptTTS.txt` (excluding valid vocal-burst tags).
   - **Cartoon Shorts (`cartoon-shorts/`) Word Budget:** Keep spoken word count (counting spelled-out numbers, excluding `<vocal>` bursts) strictly **≤ 185 words** (**165–180 target**) and verify with `tighten_voice.py --check-script` before TTS so the tightened voiceover stays **≤ 60.0 s**.
3. **Save `VOICE_GENERATION_CONFIG.md`** with Voice (`Orus` / `Charon` / `Puck`), Speed (`1.02x–1.05x`), locked System Style prompt, and pronunciation guide.
4. **Update `docs/CURRENT_TASK.md` and `docs/SESSION_LOG.md`**.
