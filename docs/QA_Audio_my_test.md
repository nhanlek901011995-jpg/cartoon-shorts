# QA Audio Test Protocol (CapCut & Remotion — Unified Timeline Audio QA)

## Mục đích & Quy trình sử dụng
File này dùng để kiểm định độc lập và bắt buộc chất lượng âm thanh cho **cả 2 nền tảng**:
- **Mode A — CapCut:** Sau khi chạy xong `AUDIO_WORKFLOW_TEMPLATE.md` hoặc đặt âm thanh vào `draft_content.json`.
- **Mode B — Remotion:** Sau khi gắn `<Audio>` / `<Sequence>` hoặc render/mix `mix.wav` (ví dụ trong `cartoon-shorts/remotion-app`).

**Quy trình gọi:**
1. Hoàn thành bước chèn/mix âm thanh của dự án (CapCut hoặc Remotion).
2. Gọi `QA_Audio_my_test.md` (có thể chỉ định tên dự án hoặc composition).
3. AI bắt buộc phải tự nhận diện Mode (`CapCut` hay `Remotion`), chạy script Python + `ffmpeg`/`ffprobe` thực tế trên file dự án và trả về kết luận: **[PASS]** hoặc **[NEEDS_FIX]**.

---

## Nhận diện Mode & Thu thập Đầu vào (Platform Adapter)

### Mode A: CapCut (`draft_content.json`)
- **Nguồn đọc:** `draft_content.json` (`materials.audios`, `tracks`) và bản mirror `Timelines/.../draft_content.json`.
- **Ánh xạ Track:** Track 5 = Music, Track 6 = Ambience, Track 7 = Transitions SFX, Track 8 = Hero SFX, Track 9 = Tactile Accents, Narration = Voice-Over.
- **Thông số mỗi clip:** `filepath`, `source_timerange.start / duration`, `target_timerange.start / duration`, `volume`.

### Mode B: Remotion (`cartoon-shorts/<id>-short/` + `remotion-app/public/<id>/`)
AI tự động tìm kiếm (auto-discover) theo thứ tự ưu tiên sau (người dùng không cần nhập lại đường dẫn thủ công nếu đang làm trong dự án):
- **Thư mục dự án (`<project_folder>`):** `cartoon-shorts/<id>-short/` (suy ra từ composition đang làm hoặc `remotion-app/src/videos/<id>/`).
- **Stems gốc:** `<project_folder>/audio_assets/` (hoặc `<project_folder>/audio/assets/`).
- **Script mix / Cue manifest:** `<project_folder>/audio/` (`mix_from_assets.py`, `audio_cues.json`, `AUDIO_CUE_SHEET.csv`).
- **Master mix & Voice trong Remotion:** `remotion-app/public/<id>/mix.wav` và `remotion-app/public/<id>/voice.wav` (cùng `<project_folder>/voice/voice.wav` nếu có).

AI hỗ trợ cả **2 kiểu gắn audio** trong Remotion:
1. **Kiểu B1 — Multi-track `<Audio>` / `<Sequence>` trong TSX (hoặc `audio.ts` / `props.json`):**
   - Thu thập toàn bộ `<Audio src={staticFile(...)} ... />` cùng `from`, `durationInFrames`, `startFrom` (tính theo giây = `frames / fps`), `volume`, và phân loại vai trò (`vo`, `music`, `ambience`, `transition_sfx`, `hero_sfx`, `accent`).
   - Toàn bộ đường dẫn `staticFile("...")` ánh xạ tới `remotion-app/public/...`.
2. **Kiểu B2 — Master Mix (`<Audio src={staticFile("<id>/mix.wav")} />`):**
   - Đọc `<project_folder>/audio/mix_from_assets.py` (hoặc `audio_cues.json`) để lấy danh sách từng cue/stem (`start_s`, `dur_s`, `volume`, `role`) trỏ vào `<project_folder>/audio_assets/`, chạy đủ 7 test trên từng stem + đo **Master Mix Loudness** trên `remotion-app/public/<id>/mix.wav`.
   - Nếu dự án không còn `audio_assets/` hay script mix (chỉ có `mix.wav`): kiểm tra **Test 1 (Silence Gaps)** bằng `silencedetect`, **Test 4 (Duration vs `durationInFrames / fps` & `voice.wav`)**, **Test 5 (Asset Existence)**, và **Master Mix Loudness** (`ffmpeg loudnorm` / `ebur128`: Integrated `-16` đến `-12.5 LUFS`, True Peak `<= -1.0 dBTP`, không clipping `max_volume < -0.5 dBFS`).

---

## Yêu cầu đối với AI khi nhận lệnh kiểm tra này
* **Không được suy đoán hay đọc lướt:** Bắt buộc chạy Python kết hợp `ffmpeg` / `ffprobe` để phân tích sóng âm (waveform) thực tế.
* **Kiểm tra 100% clip / cue âm thanh:** Quét toàn bộ Narration/VO, Music, Ambience, Transitions SFX, Hero SFX, Tactile Accents (hoặc toàn bộ stem + `mix.wav`).
* **Báo cáo trung thực:** Liệt kê rõ ràng clip/cue nào đạt, clip/cue nào lỗi và số đo âm học cụ thể.

---

## 7 Bài Test Kiểm định Bắt buộc (7 Deterministic Audio Tests)

### Test 1: Dead Air Test (Chống đoạn câm lặng)
* **Tiêu chuẩn:** Đỉnh âm của lát cắt (`slice_max_volume`) phải $\ge -25.0\text{ dBFS}$.
  - *(Remotion `mix.wav`)*: Không có khoảng câm kéo dài bất thường (`silencedetect` ngưỡng `-45 dB`, `d >= 1.5s`) ở đầu video hoặc giữa các câu thoại khi lẽ ra phải có ambience/nhạc nền.
* **Lỗi:** Nếu lát cắt có đỉnh âm $<-25.0\text{ dBFS}$ (hoặc $<-30\text{ dBFS}$), chứng tỏ clip cắt trúng khoảng lặng đầu file (pre-roll silence), hiệu ứng không phát ra tiếng động.

### Test 2: Transient Alignment Test (Chống cắt trượt cú va đập / tiếng động chính)
* **Tiêu chuẩn:** Chênh lệch giữa đỉnh của toàn bộ file (`full_max_volume`) và đỉnh của lát cắt (`slice_max_volume`) phải $\le 3.0\text{ dB}$.
* **Lỗi:** Nếu $\text{full\_max} - \text{slice\_max} > 3.0\text{ dB}$ (đặc biệt clip có `start: 0.0s` hoặc `startFrom: 0`), chứng tỏ âm thanh chính (cú gõ, tiếng rít, tiếng nổ) nằm ở đoạn sau của file và đã bị cắt trượt.

### Test 3: Audibility & Masking Test (Chống át tiếng / Âm lượng quá nhỏ)
* **Tiêu chuẩn:** Tính mức phát thực tế:
  $$\text{effective\_peak} = \text{slice\_max\_volume} + 20 \log_{10}(\text{volume})$$
  - **Hero SFX (CapCut Track 8 / Remotion `hero_sfx`):** $\text{effective\_peak}$ từ **`-15.0 dBFS` đến `-8.0 dBFS`**.
  - **Transitions SFX (CapCut Track 7 / Remotion `transition_sfx`):** $\text{effective\_peak}$ từ **`-18.0 dBFS` đến `-10.0 dBFS`**.
  - **Tactile Accents (CapCut Track 9 / Remotion `accent`):** $\text{effective\_peak}$ từ **`-22.0 dBFS` đến `-12.0 dBFS`**.
* **Lỗi:** Bất kỳ clip SFX nào có $\text{effective\_peak} < -25.0\text{ dBFS}$ sẽ bị tiếng gió/tiếng ồn nền ($-24\text{ dB}$) và nhạc nền ($-21\text{ dB}$) nuốt trọn (acoustic masking).

### Test 4: Timeline Integrity & Drift Test (Bảo toàn thời lượng tuyệt đối)
* **Tiêu chuẩn:**
  - **CapCut:** Tổng thời lượng timeline trong `draft_content.json` khớp tuyệt đối với Voice-Over/Kịch bản (độ lệch strictly **$0\ \mu\text{s}$**).
  - **Remotion:** Tổng thời lượng audio (`mix.wav` / VO + `<Audio>` cuối cùng) khớp với `durationInFrames / fps` của composition (sai số $\le \frac{1}{\text{fps}}$, tức tối đa 1 frame), không có cue bị cắt cụt cuối video hoặc trôi khỏi timeline.
* **Lỗi:** Có clip tràn ngoài timeline hoặc lệch tổng thời lượng so với kịch bản/composition.

### Test 5: Asset Existence & Parity (Tồn tại file & Đồng bộ)
* **Tiêu chuẩn:**
  - **Chung (CapCut & Remotion):** 100% đường dẫn file audio (`materials.audios` ở CapCut; `staticFile(...)` trong `public/` ở Remotion) phải tồn tại thực tế trên đĩa cứng (`os.path.exists`) và đọc được qua `ffprobe`.
  - **Riêng CapCut (Dual-Draft Parity):** File root `draft_content.json` và file mirror `Timelines/.../draft_content.json` phải đồng nhất 100% (cùng mã băm SHA-256).

### Test 6: Music Bed Continuity & Anti-Looping Test (Nhạc nền liền mạch & Chống lặp vụn)
* **Tiêu chuẩn:**
  - **Độ dài file $\ge$ Thời lượng cảnh:** Độ dài vật lý thực tế của file nhạc (`phys_dur` đo bằng `ffprobe`) $\ge \text{tgt\_dur\_s} - 0.5\text{s}$.
  - **Chống file mẫu / stub:** Cấm dùng file stub ngắn ($< 30\text{s}$). Ưu tiên bản đầy đủ (120s – 240s).
  - **Chống lặp vụn (Anti-Tiling/Looping):** Mỗi phân đoạn nhạc nền (Track 5 ở CapCut / `<Audio loop={false}>` ở Remotion) phải là **1 clip dài liền mạch duy nhất** (cấm tile/loop nhiều lát cắt liên tiếp; 2 phân đoạn kế tiếp không dùng chung 1 file/material).
  - **Mức âm lượng nhạc nền:** `max_volume` $\ge -15.0\text{ dBFS}$ và `mean_volume` $\ge -50.0\text{ dBFS}$.
* **Lỗi:** File nhạc ngắn hơn cảnh, file stub $< 30\text{s}$, hoặc lặp vụn liên tiếp $\rightarrow$ **[NEEDS_FIX]**.

### Test 7: Ambience Inaudibility & Master Signal Level Test (Chống Ambience câm / Quá nhỏ)
* **Tiêu chuẩn kiểm định:**
  1. **Mức tín hiệu file gốc (`raw_max_volume` & `raw_mean_volume`):**
     - `raw_max_volume` $\ge -15.0\text{ dBFS}$ và `raw_mean_volume` $\ge -35.0\text{ dBFS}$.
     - Cấm dùng file gốc câm lặng (`mean < -45.0 dBFS` hoặc `max < -20.0 dBFS`); bắt buộc chạy `ffmpeg loudnorm=I=-16:TP=-1.5:LRA=7` trước khi đưa vào timeline.
  2. **Mức phát thực tế (`effective_peak` & `effective_mean`):**
     $$\text{effective\_peak} = \text{slice\_max\_volume} + 20 \log_{10}(\text{volume})$$
     $$\text{effective\_mean} = \text{slice\_mean\_volume} + 20 \log_{10}(\text{volume})$$
     - **Ngưỡng đạt:** $\text{effective\_peak}$ từ **`-22.0 dBFS` đến `-15.0 dBFS`** và $\text{effective\_mean} \ge -40.0\text{ dBFS}$ (volume slider khoảng `0.150–0.250` nếu file đã chuẩn hóa).
  3. **Chống âm thanh phòng trống rỗng:** Cảnh ngoài trời/thiên nhiên không dùng "empty room tone" trong nhà để thay thế.
  4. **Bổ sung cho Remotion Master Mix (`mix.wav`):** Nếu kiểm tra file mix tổng, kiểm tra thêm `ebur128` Integrated Loudness (`-16.0` đến `-12.5 LUFS`) và True Peak (`<= -1.0 dBTP`, không clipping).

### Test 8: Asset Reuse & Freshness Disclosure (Hỏi & Minh bạch tái sử dụng file audio cũ)
* **Câu hỏi bắt buộc:** Khi chạy QA, agent phải tự kiểm tra (hoặc đối chiếu `SHA-256` với các thư mục dự án khác trong workspace) và trả lời trung thực: **"Có tái sử dụng file audio nào từ các video trước đó không?"**
* **Tiêu chuẩn:**
  - Liệt kê rõ **từng file tái sử dụng** (nếu có) kèm lý do vì sao thật sự phù hợp với hành động/tông cảnh hiện tại (theo Rule 17 của `AUDIO_WORKFLOW_TEMPLATE.md`).
  - Liệt kê rõ **từng file mới** (tải mới cho dự án này).
  - Nếu phát hiện tái sử dụng **nhạc nền (`MUS-xxx`)** hoặc **SFX đặc trưng** một cách lười biếng (không hợp tông cảnh) mà chưa gợi ý tải nhạc/SFX mới $\rightarrow$ **[NEEDS_FIX]**.

---

## Kịch bản Python mẫu (Hỗ trợ cả CapCut & Remotion)

```python
import json
import os
import subprocess
import re
import math
import hashlib

def get_duration(filepath):
    cmd = ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", filepath]
    out = subprocess.check_output(cmd, text=True).strip()
    return float(out)

def get_volume_stats(filepath, start_s=None, dur_s=None):
    cmd = ["ffmpeg", "-hide_banner", "-nostats"]
    if start_s is not None:
        cmd.extend(["-ss", f"{start_s:.6f}"])
    if dur_s is not None:
        cmd.extend(["-t", f"{dur_s:.6f}"])
    cmd.extend(["-i", filepath, "-af", "volumedetect", "-f", "null", "NUL"])
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    m_max = re.search(r"max_volume:\s*([-0-9.]+)\s*dB", proc.stderr)
    m_mean = re.search(r"mean_volume:\s*([-0-9.]+)\s*dB", proc.stderr)
    return (float(m_max.group(1)) if m_max else None, float(m_mean.group(1)) if m_mean else None)

def check_clip(role, filepath, start_s, dur_s, volume):
    # Dùng chung cho cả CapCut clip và Remotion <Audio> cue
    if not os.path.exists(filepath):
        return [f"MISSING_FILE: {filepath}"]
    full_max, full_mean = get_volume_stats(filepath)
    slice_max, slice_mean = get_volume_stats(filepath, start_s, dur_s)
    vol_db = 20 * math.log10(max(volume, 1e-6))
    eff_peak = slice_max + vol_db
    eff_mean = slice_mean + vol_db
    errs = []
    if slice_max < -25.0:
        errs.append(f"DEAD_AIR (slice_max={slice_max:.1f} dBFS)")
    if full_max - slice_max > 3.0:
        errs.append(f"TRANSIENT_LOSS (diff={full_max - slice_max:.1f} dB)")
    if role in ("hero_sfx", "transition_sfx", "accent") and eff_peak < -25.0:
        errs.append(f"MASKED_SFX (eff_peak={eff_peak:.1f} dBFS)")
    if role == "ambience":
        if full_max < -15.0 or full_mean < -35.0:
            errs.append(f"LOW_RAW_AMBIENCE (max={full_max:.1f}, mean={full_mean:.1f})")
        if eff_peak < -25.0 or eff_mean < -42.0:
            errs.append(f"INAUDIBLE_AMBIENCE (eff_peak={eff_peak:.1f}, eff_mean={eff_mean:.1f})")
    if role == "music":
        phys_dur = get_duration(filepath)
        if phys_dur < 30.0 or phys_dur < dur_s - 0.5:
            errs.append(f"MUSIC_TOO_SHORT (phys={phys_dur:.1f}s < tgt={dur_s:.1f}s)")
    return errs
```

---

## Định dạng Báo cáo Đầu ra bắt buộc

AI phải trả về kết quả theo đúng 1 trong 2 khuôn mẫu sau:

### Trường hợp 1: ĐẠT TIÊU CHUẨN
```markdown
# KẾT QUẢ KIỂM THỬ ÂM HỌC: [PASS]

- Nền tảng: [CapCut / Remotion] — Dự án: [Tên dự án / CompositionId]
- Tổng số clip/cue đã kiểm tra: [X] (VO: [V], Music: [M], Ambience: [A], Transitions: [T], Hero SFX: [H], Accents: [C])
- Dead Air (Test 1): 0 lỗi.
- Hụt Transient (Test 2): 0 lỗi.
- Ngưỡng nghe SFX (Test 3): 100% clip nghe rõ trên nền nhạc/gió.
- Độ lệch thời lượng (Test 4): Đạt (CapCut: 0 us | Remotion: khớp `durationInFrames / fps` = [T]s).
- Tồn tại & Đồng bộ file (Test 5): 100% file tồn tại (CapCut: khớp 100% SHA-256).
- Nhạc nền Anti-Looping (Test 6): 100% PASS (liền mạch, không lặp vụn).
- Âm lượng Ambience & Master Mix (Test 7): 100% PASS (đạt chuẩn phát thanh).
- Minh bạch tái sử dụng file (Test 8): [Không tái sử dụng / Có tái sử dụng có chọn lọc: liệt kê file & lý do phù hợp; danh sách file mới].

=> KẾT LUẬN: ĐẠT YÊU CẦU XUẤT XƯỞNG / KHÔNG CẦN CHỈNH SỬA THÊM.
```

### Trường hợp 2: CẦN SỬA LỖI
```markdown
# KẾT QUẢ KIỂM THỬ ÂM HỌC: [NEEDS_FIX]

- Nền tảng: [CapCut / Remotion] — Dự án: [Tên dự án / CompositionId]
- Phát hiện [N] vấn đề âm học cần khắc phục:

1. Clip/Cue [ID] - [Tên file] ([Track X / `<Audio>` @ Zs]):
   - Lỗi: [DEAD AIR / HỤT TRANSIENT / BỊ ÁT TIẾNG / AMBIENCE CÂM / LỆCH THỜI LƯỢNG / THIẾU FILE]
   - Đo đạc thực tế: Lát cắt = [A] dB | Toàn file = [B] dB (Hụt [C] dB) | Âm lượng phát = [D] dBFS
   - Đề xuất sửa: Chỉnh `start` / `startFrom` sang [S]s, nâng `volume` lên [V], hoặc chạy `ffmpeg loudnorm`.

2. ...

=> KẾT LUẬN: CẦN KHẮC PHỤC CÁC MỤC TRÊN TRƯỚC KHI XUẤT VIDEO.
```
