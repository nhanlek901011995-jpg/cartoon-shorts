# Master QA Checklist — Cartoon 3D Shorts (Pre-Render & Post-Render Audit)

> **Phạm vi áp dụng:** Mọi dự án video ngắn dọc 9:16 trong `cartoon-shorts/` (`Remotion + Three.js` 2D-in-3D toon style).  
> **Nguồn chuẩn hợp nhất:** [`SKILL.md`](file:///c:/Projects/cartoon-shorts/claude-animated-shorts/SKILL.md), [`AUDIO_WORKFLOW_TEMPLATE.md`](file:///c:/Projects/GEM/NanoBanana_Video_Automation/AUDIO_WORKFLOW_TEMPLATE.md), [`QA_Audio_my_test.md`](file:///c:/Projects/GEM/NanoBanana_Video_Automation/QA_Audio_my_test.md), [`Custom_3_Metadata.md`](file:///c:/Projects/cartoon-shorts/docs/Custom_3_Metadata.md), và các bài học thực chiến từ `ChristmasBanShort` (2026-11-28), `SunglassesSpyShort` (2026-11-29) & `CharacterPlane3D` (2026-12-19).

---

## Cách sử dụng (How to Run)

Chạy bảng đối chiếu này theo **2 chế độ** để đánh giá video đã đạt mức tốt nhất có thể hay còn điểm thiếu/lỗi cần sửa:

1. **Mode 1 — `Pre-Render QA` (BẮT BUỘC trước khi render 2K):**
   - Thực hiện sau khi hoàn thành dựng cảnh 3D, nhân vật, camera, và mix âm thanh (`mix.wav`).
   - Kiểm tra bằng `npx tsc`, script kiểm định audio (`qa_audio_test.py` / `QA_Audio_my_test.md` Mode B), và chụp **chỉ ảnh tĩnh (`npx remotion still`)** lưu tạm trong `c:\Projects\cartoon-shorts\_tmp\<task-name>\` (**tuyệt đối 0 clip `.mp4` trong lúc kiểm tra từng cảnh**).
   - Mục tiêu: Phát hiện sớm lỗi ánh sáng/bóng đổ, chất liệu phẳng, nhân vật cứng/đơ, chồng lấn 3D, lệch khung hình hero, hoặc lỗi âm thanh trước khi tốn ~10–15 phút render GPU.
2. **Mode 2 — `Final Master QA` (BẮT BUỘC sau khi xuất 2K Master):**
   - Thực hiện ngay sau khi chạy `render_master.py` tạo file `<Name>_2K_nosubs.mp4`.
   - Chạy `ffprobe`, [`short_qa.py`](file:///c:/Projects/cartoon-shorts/claude-animated-shorts/templates/scripts/short_qa.py), `ffmpeg ebur128`, kiểm tra `06_METADATA.md`, và trích frame kiểm tra thực tế từ file `.mp4` đầu ra.

> **Nguyên tắc đánh giá trung thực:** AI không được đánh dấu đạt (`PASS`) nếu chưa chạy lệnh/mở ảnh kiểm tra trực tiếp. Mọi hạng mục chưa đạt hoặc thiếu phải được liệt kê vào bảng **Gap-Fix (`P0 / P1 / P2`)** kèm file, frame và hướng sửa cụ thể.

---

## 8 Trụ Cột Kiểm Định Chất Lượng (8 QA Pillars)

### Pillar 1 — Script, Voice & Hook (Kịch bản, Giọng đọc & 6s Đầu)

- [ ] **Cấu trúc kịch bản bắt buộc (`Cinematic Escalation Formula` ONLY):** Kịch bản mới **BẮT BUỘC** theo **Mode 1 — Cinematic Underdog** (ngôi 3) hoặc **Mode 2 — Immersive POV `Imagine...`** (ngôi 2); **cấm dùng Formula A & Formula B cũ và không ép `"Luckily / Unluckily"`**. Kiểm tra đủ: Hook không tên riêng/năm tháng/thuật ngữ, `1–2` câu thoại trực tiếp ngắn (`4–9` từ), leo thang bằng thước đo mắt thấy, có nhịp ***False Proof*** ở giữa phim, đẩy giải thích xuống `10–14 s` cuối và cắt phựt (không outro/CTA).
- [ ] **Channel Signature Check (Nhận diện kênh bắt buộc — 100% Trong 3D):** (1) Thống nhất mực nâu espresso `#312119` + nét đầu 1 bên dày – 1 bên mảnh cho `BeanCharacter2D` & 2 mascot không tai; (2) **0% nhân vật/bảng 2D nổi ngoài 3D** — cả `Raccoon2D` (False Proof/2nd Mockery `~0:20–0:36`, `mug`, `smug`/`deadpan`, đứng tiền/trung cảnh 3D hoặc ló sau đạo cụ gần nhìn thẳng camera) + 1 Easter egg `Raccoon2D` nhỏ nấp kín hậu cảnh 3D + **`Owl2D` Late Mechanism Reveal (`~0:47–0:58`, `point`, `mouthOpen` khớp `words.json`)** đều đứng trực tiếp trong `<ThreeCanvas>` qua `<CharacterPlane3D normalProfile="mascot" />` cạnh vật thể 3D/mặt cắt X-ray (hoặc ló nhẹ `1.2–1.5 s` gật gù nếu Climax đã tự giải thích rõ; nếu cơ chế trừu tượng thì dựng bảng/khung vẽ/poster 3D thật nền kem `#FFF9DF/#F6E9A8` viền `#312119` ngay trong phòng 3D cho `Owl2D` đứng cạnh chỉ & nhép miệng); (3) **False Proof → Climax Snap Flip** đúng flip màu/camera kick/SFX CC0 (*ding* xanh ngọc–vàng sáng ↔ *thud* cam đỏ–tối + chớp ẩn đổi mặt `4–6 f`).
- [ ] **Giới hạn thời lượng (Hard Duration Cap):** Tổng độ dài voice/video sau [`tighten_voice.py`](file:///c:/Projects/cartoon-shorts/claude-animated-shorts/templates/scripts/tighten_voice.py) đạt mục tiêu **48–58 s** và **bắt buộc ≤ 60.0 s** (trừ khi user duyệt ngoại lệ có chủ đích). *(Áp dụng cho Shorts 9:16; video dài 5–8 phút 16:9 đối chiếu theo [`LONGFORM_5_8MIN_PLAYBOOK.md`](file:///c:/Projects/cartoon-shorts/docs/LONGFORM_5_8MIN_PLAYBOOK.md).)*
- [ ] **Độ dài kịch bản (`ScriptTTS.txt`):** **165–180 spoken words** (**hard cap 185 spoken words**, đếm cả số đã viết thành chữ, không tính vocal bursts), đã chạy `python tighten_voice.py --check-script` trước khi tạo TTS. *(Shorts 9:16; video dài 5–8 phút theo `LONGFORM_5_8MIN_PLAYBOOK.md`.)*
- [ ] **Chuẩn TTS Gemini (No Invented Tags):** Không chèn tag tự chế (`<curious>`, `<excited>`, `<deadpan>`, `<pause>`, `[...]`); số/năm đều viết bằng chữ tiếng Anh; chỉ dùng tối đa 2–4 trong 13 vocal bursts hợp lệ (`<gasp>`, `<chuckle>`, `<sigh>`, ...).
- [ ] **Nhịp giọng & khoảng lặng (`voice/voice.wav`):** Khoảng nghỉ giữa câu/từ tối đa **≤ 0.25 s** (~90% span có tiếng, tốc độ nói tự nhiên không lạm dụng `atempo`), cấu hình lưu đầy đủ trong `VOICE_GENERATION_CONFIG.md`.
- [ ] **Frame 0 tự giải thích ở kích thước điện thoại:** Nhìn Frame 0 ở cỡ màn hình điện thoại trả lời được ngay *"Chuyện gì đang xảy ra?"* — chủ thể nguyên vẹn, chữ/biển hiệu lớn rõ ràng, không mở đầu bằng trang giấy chữ nhỏ hoặc vật thể bị cắt mép.
- [ ] **Reveal on Phrase & Punch on Word:** Hình ảnh diễn đúng câu hook; cao trào/câu chốt giáng đúng nhịp nói (**punch-in + impact kick + flash trong 4–8 frames**), camera chuyển động liên tục mỗi giây (không đứng yên > 1.5 s).
- [ ] **Kiểm chứng Hook từ Master (Mode 2):** Trích frame tại `0s, 0.5s, 1s ... 6.5s` từ file `.mp4` thành phẩm để đọc như người xem thật.

---

### Pillar 2 — 3D World, Lighting, PBR Materials & `.glb` Hero Props (Ánh sáng, Không gian, Chất liệu & Mô hình 3D)

#### 2.1 Ánh sáng & Bầu không khí (Lighting & Atmosphere)
- [ ] **Nắng xiên & Tương phản Ấm–Lạnh (Warm Sun vs. Cool-Lavender Bounce):** Đặt góc nắng tạo khối rõ (`sunI ~3.45`, `hemiI ~0.42–0.44`, tránh chiếu thẳng mặt gây bệt phẳng); vùng tối dùng bóng tím dịu (`LOOK.day.bounce`, `sideTint` lavender) giúp thế giới trong trẻo, không xám đục.
- [ ] **Bóng đổ thực ban ngày (Daytime Cast Shadows):** Bật `LIGHTS.day.actorShadow = true` và `mesh.castShadow = true` cho nhân vật/đạo cụ thực; bỏ bóng oval giả trùng lặp (`fxShadow`) khi đã có bóng đổ thật.
- [ ] **Hạt bụi không khí, Tia nắng & Chuyển thời gian (Dust, Shafts & Time-of-Day):** Có bụi sáng lơ lửng (`makeDustMotes()`), tia nắng chéo/đèn rọi (`makeLightShaft()`), bóng mây trôi trên ngoại cảnh (`makeCloudShadow()`), chuyển thời gian mượt (`todAt` ngày → hoàng hôn → đêm) và vignette nhẹ (`GRADE_DAY2`) không làm tối góc nặng.
- [ ] **Bóng râm loang tán cây / mái hiên & Mặt sạch ban đêm:** Với cảnh dưới tán lá/mái hiên, đặt `PlaneGeometry` bóng loang (`alphaTest: 0.5` + `customDepthMaterial`) dọc tia `sunPos → headPos` (`shadow.radius >= 4.0`). Ở cảnh đêm (`LIGHTS.night`), mặt nhân vật vẫn **trắng sạch** (không xám bùn), đèn pha/đèn đường rọi sáng rõ vùng trước mặt.
- [ ] **Ánh sáng hắt màu từ nguồn sáng cận cảnh (Practical `PointLight` Bounce):** Khi nhân vật đứng cạnh màn hình, đèn LED, radio xanh, lửa hay biển phát sáng, đặt **`PointLight` thực** (`0–2` `PointLight` mỗi shot) chiếu trực tiếp lên **`<CharacterPlane3D />`** (`normalProfile="bean"|"mascot"`, normal map đầu cầu + thân trụ) để ánh sáng màu ôm tự nhiên qua mặt và thân.
- [ ] **Tách nền hậu cảnh & Đám đông (Backdrop Separation):** Đám đông/cây cối/tòa nhà nền giảm độ bão hòa ~22–25% và phủ lớp sương xanh tím nhẹ (`#d4dceb`) + DOF hợp lý để nhân vật chính bật hẳn ra phía trước.

#### 2.2 Chất liệu Không gian & Dựng cảnh PBR (Materials & Set Dressing)
- [ ] **Chất liệu Nội thất đầy đủ (`attachRoomEnv` + 3-Tier Walls):**
  - Bật `attachRoomEnv(gl, scene, ~0.55)` cho phản xạ vật liệu thật.
  - Tường phòng dựng **3 tầng**: chân tường gỗ (`wainscoting`) + mảng tường PBR (`pbrPlaster`/`pbrWood` đủ `map + bumpMap + roughnessMap`) + phào trần (`crown molding`), cấm tường 1 màu bệt.
  - Sàn gỗ/gạch/thảm (`pbrWood`, `pbrCarpet`, `makeBraidedRug`), cửa panel (`makePanelDoor`), cửa sổ có rèm voan (`makeSheerCurtain`), bàn ghế/tủ/kệ đều có `makeContactShadow()` bám đất (không bay lơ lửng).
- [ ] **Chất liệu Ngoại thất, Sân bãi & Micro-Texture cận cảnh:**
  - Mặt sân/đất dùng texture độ phân giải cao (`512–1024 px`) kèm `bumpMap` + `roughnessMap` tạo sọc cắt, vết mòn thực tế (vết giày, bụi phấn, nứt/sỏi nhựa đường, vạch đường mòn); kết hợp `THREE.InstancedMesh` 1 draw call cho khóm cỏ/đá nhỏ (`NOINK`, `castShadow = false`, loại trừ sạch vùng logo, bàn, bục).
  - Đạo cụ cận cảnh có micro-texture: vết mưa chảy + ốc vít 3D trên biển hiệu, đường chỉ khâu + lỗ da trên ghế xe, kim loại gõ búa (`hammered metal`); vật liệu tối/bóng (mũ bảo hiểm, kính, kim loại đen) dùng `MeshPhongMaterial` mượt (không dùng `twoTone()` để tránh dải sọc xám).
- [ ] **Độ sâu 3 lớp & Chân trời vô tận 360° (Endless Horizon):** Đủ tiền cảnh gần ống kính (`FOREGROUND`), trung cảnh diễn xuất, và hậu cảnh/chân trời mở rộng **`≥ 220–400 m`** (`RepeatWrapping`) bao quanh 360° bởi đồi/cây/nhà xa hòa sương chân trời (`fog = horizonColor`) + vòm trời đầy đủ — **0 mép sàn cụt, 0 `void` trống** ở mọi góc máy.
- [ ] **Biển hiệu & Màn hình có khối 3D thực:** Bảng điểm/màn hình/biển hiệu có khung viền bezel 3D nhô ra, nóc/loa/chân giằng, dải LED viền HDR trên `NOINK`; chữ dùng `unlit` sắc nét và **tuyệt đối không để chữ đè vào ô số**.

#### 2.3 Mô hình 3D (`.glb` Hero Props) thay thế khối hộp thô
- [ ] **Ưu tiên `.glb` cho vật dụng phức tạp:** Các đạo cụ giàu chi tiết (mũ bảo hiểm có khung mặt, máy quay TV + chân máy, bóng khâu múi, laptop mở, vành + lưới rổ bóng rổ, xe cộ, dụng cụ cầm tay) nên dùng `.glb` thay vì ghép hộp primitive thô.
- [ ] **Ngân sách VRAM GTX 1050 (3GB):** Tổng dung lượng toàn bộ `.glb` trong 1 video **≤ 2.5–3.0 MB**; load song song trong `loadKit()` kèm fallback hình khối cơ bản nếu lỗi tải.
- [ ] **Chuẩn hóa `fitGlb()` & Góc khoe chi tiết:** Auto-scale theo chiều cao đích, đặt pivot chạm đáy (`y = 0`), bật `castShadow`/`receiveShadow` trên layer `0` (giữ viền `InkPass`), xóa sub-mesh thừa dính kèm (ví dụ quả bóng bay lơ lửng trong file hoop), và xoay góc **front-3/4** khoe rõ chi tiết 3D (như khung mặt mũ, bàn phím laptop).
- [ ] **Bản quyền `.glb` (`cc_batbuoc.txt`):** Chỉ dùng CC0 hoặc CC BY 3.0; mọi file CC BY bắt buộc ghi đủ tên model, tác giả, link nguồn, license vào `projects/<id>-short/cc_batbuoc.txt`.

#### 2.4 Bố cục & Chống xuyên sàn (Set Separation & Floor Hygiene)
- [ ] **Bố cục liền mạch Nội thất ↔ Ngoại thất (Connected Floorplan):** Mọi khu vực câu chuyện đặt liền kề nhau trên cùng bản đồ 3D (`4–14 m`, nối bằng đường đi, hành lang, cầu, cửa/cửa sổ mở); không gian trong phòng mở thông ra ngoại cảnh thật để camera bay mượt từ ngoài vào trong và ngược lại mà **không cắt cứng** và **không để `void`**.
- [ ] **Chống xuyên sàn & Z-Fighting (`y >= 0.02–0.03 m`):** Sàn trong nhà, thảm, bục đứng đặt cao hơn mặt đất ngoài trời tối thiểu `0.02–0.03 m`; đặt `castShadow = false` cho mặt đất/thảm phẳng; giữ `shadow.bias = -0.0015`, `shadow.normalBias = 0.045`.

---

### Pillar 3 — Character Craft, Proportions, Living Motion & Action Physics (Nhân vật, Tỉ lệ, Biểu cảm & Vật lý)

#### 3.1 Tạo hình, Tỉ lệ cơ thể & Tư thế (Silhouette, Proportions & Poses)
- [ ] **Khung chuẩn `BeanCharacter2D` + `CharacterPlane3D` (thay thế `rig3d.ts` cũ):** Nhân vật người mới **bắt buộc** dùng khung chuẩn `BeanCharacter2D` (`400×780`, đầu méo hữu cơ `blobPts`, thân pear-bean cao mảnh cổ/vai rộng sát dưới cằm, tay chân que dài mảnh) bọc trong **`<CharacterPlane3D />`**; neo đúng lòng bàn chân chạm sàn (`y = 0`) kèm bóng tiếp xúc mờ để đứng vững không trượt/bay. *(Ghi chú: `rig3d.ts` / `headBlob()` / `capsulePts()` / `solveIK3D` chỉ giữ làm tham khảo cho dự án Canvas2D legacy cũ.)*
- [ ] **Trang phục, Tóc/Mũ bám xoay 360° & Nhận diện vai:** Chỉ tùy biến `hair`, `hat`, `glasses`, `facialHair`, `mouthProp`, `outfit`, `belt`, `holster` qua `preset`/`appearance`; đảm bảo tóc/mũ/áo gile/thắt lưng bám mượt cả 3 zone (`front` / `profile` / `back`) khi xoay (`clothesOnCylinder`) và phân biệt rõ các vai.
- [ ] **Tư thế biểu cảm đa dạng & Tương tác đạo cụ thực:** Nhân vật không chỉ đứng thẳng đơ — có ngồi gập gối, quỳ, cúi, giơ tay chỉ trỏ, vươn người, và khi cầm/đặt vật thì tay chạm đúng vào đạo cụ 3D thực (`no air-hitting`).

#### 3.2 Biểu cảm Khuôn mặt & Khẩu hình theo Tiếng (Expressions & Lip-Sync)
- [ ] **Mắt phù hợp từng ngữ cảnh (Context-Aware Eyes):**
  - Mắt to tròn mở (`wide` / `shock`) cho trạng thái tò mò, vui, ngạc nhiên.
  - Mắt xếch mí sắc (`angry` trên `stern`) cho cảnh đối đầu, căng thẳng, tức giận.
  - Mắt mí cắt ngang (`deadpan`) cho cảnh thờ ơ, châm biếm, mặt lạnh.
- [ ] **Khẩu hình khớp giọng nói (`voice/words.json`) & Chi tiết mặt:** Khi nhân vật trực tiếp nói/hét trên khung hình, đóng/mở miệng bám đúng mốc `[w.s, w.e]` trong `voice/words.json` (không dùng nhịp `Math.sin(t)` cố định). Lông mày mảnh đều (`2.6u`), miệng `teeth` ô vuông bo tròn (`rrect`), lưỡi hồng trong `o`/`O`, má hồng nhẹ khi cười, `sweatDrop` gradient; đồng bộ `faceFront` và `faceSide`.

#### 3.3 Chuyển động sống, Xoay 2D 360° & Chuẩn `BeanCharacter2D` (Canonical 2D 360° Rig)
- [ ] **Dự án mới tái sử dụng `BeanCharacter2D` (`_shared/mascots/BeanCharacter2D.tsx`):** Không import `<ToonCharacter3D />` cho dự án mới (`toon-character/` chỉ giữ legacy cho dự án cũ); nhân vật người mới chỉ thay/thêm tóc, mũ, kính, râu, phụ kiện miệng, trang phục, thắt lưng/đạo cụ trên khung chuẩn `400×780`.
- [ ] **Tỉ lệ, mực nâu & nét 1 bên dày – 1 bên mảnh:** Đầu bean méo hữu cơ (`blobPts`), thân cao mảnh vai/cổ rộng sát dưới cằm, tay chân que dài mảnh; mực nâu espresso (`#312119`, không đen 100%); viền 1 bán cầu dày đậm – đối diện mảnh (`3.0→15.5 px` mặt, `3.4→13.5 px` thân).
- [ ] **Xoay thân & xoay đầu 360° mượt (`torsoTurn`, `headFollowRatio`, `headTurnOffset`):** Kiểm tra đủ 3 zone (`front` / `profile` / `back`) không bị giật/lật mặt đột ngột, không đứt nét viền, phụ kiện (mũ, râu, áo gile, thắt lưng, bao súng) chiếu trên khối trụ (`clothesOnCylinder`) tự nhiên.
- [ ] **Chuyển động sống tự nhiên (Living Motion):** Có `headTilt`, liếc mắt (`eyeLookX`/`eyeLookY`), chớp mắt `blink` (`4 frames`, `1.5–2.5 s`), lip-sync `mouthOpen` bám đúng `words.json`, và dùng `getMascotMotion` / `evaluateThreeBeatTurn` / `getHeadLeadsTorsoTurn` khi xoay.
- [ ] **Ánh sáng 3D, Bóng cắt & Độ ổn định `<CharacterPlane3D />` (`_shared/mascots/CharacterPlane3D.tsx`, alias cũ `MascotPlane3D`):**
  - Mọi nhân vật đứng trong sân khấu 3D bọc qua **`<CharacterPlane3D />`** (`alphaTest: 0.45`, `depthTest: true`, `normalProfile="bean"|"mascot"`, `customDepthMaterial` `THREE.DoubleSide` đổ bóng cắt silhouette thật, `contactShadow` tại `y = 0.004`, `noInkLayer={3}`, đồng bộ `lightAngle` qua `computeScreenLightAngle()`).
  - Kiểm tra **0 chớp/nháy** khi phát preview (persistent `CanvasTexture`) và **0 mất hình/ô trống** khi render headless (`remotion still` / `remotion render`).
  - **0% nhân vật/bảng 2D nổi ngoài 3D:** `Overlays.tsx` chỉ dùng cho phụ đề review tiếng Việt trong Studio (tắt khi render) và hiệu ứng flash/vignette chuyển cảnh; mọi nhân vật (`BeanCharacter2D`, `Raccoon2D`, `Owl2D`) và bảng giải thích đều nằm hoàn toàn trong `<ThreeCanvas>`.
- [ ] **5 Quy tắc Camera 2D-trong-3D (`_shared/mascots/stage3d.ts`):**
  1. Billboard **chỉ xoay trục Y** (`computeActorBillboardYaw`, cấm xoay pitch trục X) và đồng bộ `torsoTurn` (`computeActorRelativeTurn`).
  2. Giới hạn góc pitch camera trong khoảng **`-18°` đến `+25°`** (`clampCameraLookFor2D`), tránh góc top-down `60–90°`.
  3. Khoảng cách chiều sâu `≥ 0.25–0.35 m` giữa các nhân vật 2D (`checkActorClearance`), pivot neo tại đúng lòng bàn chân `y = 0`; bọc **100% nhân vật** bằng **`<CharacterPlane3D />`** (`alphaTest: 0.45`, `depthTest: true`) trong `<ThreeCanvas>`.
  4. Chống "dán sticker": `noInkLayer={3}` (`NOINK`), bóng tiếp xúc tại `y = 0.004` + bóng cắt silhouette `customDepthMaterial`, đồng bộ `lightAngle` qua `computeScreenLightAngle()`.
  5. Giữ nét ở cận cảnh 2K: dùng `textureHeight={1024}` (`SRGBColorSpace`; tăng lên `1536–2048` với cận cảnh 2K cực sát) trên `<CharacterPlane3D />`.

#### 3.4 Blocking, Chống xuyên & Vật lý 4-Frame (Collision & Action Physics)
- [ ] **Không nhân vật đi xuyên nhân vật (Entrance/Exit Clearance):** Nhân vật cũ đi ra hết khỏi tầm đứng trước khi nhân vật mới tiến vào.
- [ ] **Không xuyên đạo cụ/tường & Không đập vào không khí (No Air-Hitting):** Đạo cụ cầm tay khớp 100% kịch bản; đường đi không cắt bàn ghế/tường.
- [ ] **Kiểm định 4 frame liên tiếp cho mọi pha va chạm:** (`giơ lên` → `giáng xuống` → `chạm khít bề mặt 3D` → `nảy lại`) đúng chiều vật lý, tiếp xúc khít mục tiêu, hiệu ứng 2D (`fxBurst`, `sparksFx`, `dustFx`) khớp tọa độ `[x, y, z]` đúng frame chạm.
- [ ] **Đồng bộ đạo cụ 2D và 3D:** Cùng một vật thể (màu sắc, chi tiết) phải nhất quán giữa tay nhân vật 2D và trên bàn/sân 3D.

---

### Pillar 4 — Camera Framing, Shot-Scale Mix, Pacing & Reactive FX (Góc máy, Tỉ lệ khung & Nhịp dựng)

- [ ] **Tỉ lệ Shot-Scale cân bằng `20 / 40 / 40` cho 9:16:**
  - `~15–20%` Wide / Establishing (khoe quy mô thế giới).
  - `~35–45%` Medium / Two-Shot (đối thoại, tương tác 2 nhân vật + đạo cụ).
  - `~35–45%` **Medium Close-Up / Close-Up (MCU/CU)** để nhân vật/biểu cảm lấp **`45–60%` chiều cao khung hình** ở các beat Hook, Phản ứng, Punchline và Coda (tránh lạm dụng góc xa làm nhân vật bị nhỏ lọt thỏm giữa màn hình).
- [ ] **Bám sát Hero & Khung hình 2 người (`fov 44–48°`):** Hero chính nằm vùng tâm/1-3; ở cảnh 2 người, góc máy và `z` phải giữ trọn cả hai vai + đạo cụ quan trọng trong khung dọc 9:16, không cắt nửa người.
- [ ] **Mật độ chuyển động & Góc máy sáng tạo:** Đạt **`2.5–3.5 moves / 10s`**, **0 khoảng dừng > 3.5 s**, **`0` hard cuts (`cut: true` bị cấm hoàn toàn ở video Short)**; có bản **Line-by-Line Shot Plan** và tối thiểu **2–3 góc máy sáng tạo** (sát mặt đất `y = 0.25–0.4 m`, lướt qua cửa mở/khung cửa sổ, lồng khung frame-within-frame, POV).
- [ ] **Thế giới 3D phản ứng & Rung chấn (`Reactive 3D & KICKS`):** Môi trường phản ứng với câu chuyện (`crowdFlashes`, vòng sóng radio, tia lửa/bụi/giấy bay) khớp với `KICKS` rung chấn 7-frame; không đóng băng chuỗi frame `>= 12 f`.
- [ ] **Bắt buộc True One-Take 100% (`story.ts` & `Sight-line`):** Chạy 1 shot liên tục duy nhất (`SHOTS = [{ id: 1 }]`, `XFADE = {}`, `1 <ThreeCanvas>`, **`0` `cut: true`**); mọi chuyển cảnh đi mượt qua đường đi, cửa mở, cửa sổ hoặc lướt tiền cảnh (`12–26 f` snappy glide, không bay xuyên tường đặc hay nhân vật); không có cột/mái hiên/lá cây/lan can cắt ngang ngực/mặt nhân vật ở mọi keyframe; cấm vẽ trùng nhãn 2D + 3D chồng lên nhau ở cảnh sơ đồ/X-ray.
- [ ] **DOF & Khả năng đọc chữ (`dofAt` & Unlit Signs):** Biển chữ dùng `unlit` + `cInf <= 10`; DOF bật cho cận/trung cảnh (`10–16 px`), giữ cảnh toàn sắc nét.

---

### Pillar 5 — WebGL Performance & Code Hygiene (Hiệu năng WebGL & Code)

- [ ] **Kiểm tra TypeScript sạch lỗi:** Chạy tại `cartoon-shorts/remotion-app`:
  ```powershell
  npx tsc --noEmit --skipLibCheck
  ```
  Kết quả bắt buộc: **0 lỗi**.
- [ ] **Entry cô lập & Responsive Canvas:** Có file `src/entry_<id>.tsx` riêng biệt (tránh xung đột với short khác trong `src/index.ts`); `<ThreeCanvas>` đọc động `const { width, height } = useVideoConfig()` (cấm hardcode `1080x1920`).
- [ ] **Tối ưu GPU (Chuẩn GTX 1050 3GB VRAM):**
  - Gom mesh tĩnh bằng `Batch` / `batchStaticGroup()` (`mergeGeometries` + `matrixAutoUpdate = false`).
  - Dùng `THREE.InstancedMesh` (1 draw call) cho cây cỏ/đá/hạt lặp lại; tổng dung lượng `.glb` toàn cảnh `<= 2.5–3.0 MB`.
  - `sun.shadow.mapSize.set(2048, 2048)` (`shadow.radius = 4.5`); tối đa **`0–2` `PointLight`**.
  - Cache key của `CanvasTexture` / `svgCanvasCache` (`Pool` / `TexCache` / `CharacterPlane3D`) dùng trạng thái rời rạc (tuyệt đối không đưa `f` liên tục vào key); **lượng tử hóa chuyển động (`qMotion`)** khi có nhiều `<CharacterPlane3D />` cùng lúc để trúng cache `svgCanvasCache` và render 2K nhanh, ổn định.
- [ ] **Chuẩn viền mực 3D (`ink.ts` & `NOINK`):** Viền mực thế giới dùng `#030303` (`widthNear ~3.8 px` ở 1080p, tự scale khi xuất 2K 1440p); mọi billboard nhân vật, khóm cỏ `InstancedMesh`, hạt bụi, dải LED/hiệu ứng, bầu trời đặt đúng layer `NOINK`.
- [ ] **Giải phóng bộ nhớ & Tắt nhiễu hạt:** Cleanup khi unmount gọi `EffectComposer.dispose()` và `(gl as THREE.WebGLRenderer).forceContextLoss()`; hiệu ứng `film grain` đặt **OFF** (tránh phình file lên ~900 MB và bệt nét khi nén YouTube).
- [ ] **Kiểm soát phụ đề (`props_nosubs.json`):** Phụ đề xem thử tiếng Việt chỉ bật khi `!getRemotionEnvironment().isRendering` (Studio preview); file `src/videos/<id>/props_nosubs.json` chứa `{"subtitles": false}` để đảm bảo bản xuất 2K sạch chữ 100%.

---

### Pillar 6 — Audio Workflow (Gate 1–7) & 8 Deterministic Tests (`QA_Audio_my_test.md`)

- [ ] **Đủ bộ hồ sơ Gate 1–3 trong `projects/<id>-short/audio/`:**
  `AUDIO_SPOTTING_MAP.md`, `AUDIO_CUE_SHEET.csv`, `AUDIO_ASSET_SHORTLIST.md`, `AUDIO_ASSET_INVENTORY.csv`, `LICENSE_SNAPSHOT.md`, `AUDIO_ASSET_ACQUISITION_REPORT.md`, `AUDIO_CUE_LINK_MAP.md`, `AUDIO_EDITING_HANDOFF.md`.
- [ ] **Nguồn âm thanh hợp pháp & Link thật:** 100% âm thanh có bản quyền rõ ràng (ưu tiên **YouTube Studio Audio Library** và **Pixabay có khiên Content ID** / **Freesound CC0**), **tuyệt đối 0 âm thanh tổng hợp/AI tự chế**, mọi URL trỏ thẳng tới asset cụ thể (không bịa link).
- [ ] **Nhạc nền Frame 0, Khoảng Lặng Vàng & Chống lặp vụn:** Nhạc nền chạy từ Frame 0 hợp tông kịch bản, độ dài file gốc $\ge$ thời lượng phân đoạn, cấm tile/loop mảnh ngắn $< 30\text{ s}$; chuyển nhạc bằng **Sound-Masking** (`fade 1.0–1.5 s`) và chèn **Golden Silence Dip** (`0.6–1.2 s`) trước câu chốt/cao trào (Rule 16).
- [ ] **Duyệt người dùng & Ghi công:** 100% asset trong inventory đạt `USER_APPROVED` và khớp số lượng file trong `audio_assets/` (không để file trùng dư); ghi công CC BY 3.0 (cả audio lẫn 3D `.glb` nếu có) đầy đủ vào `projects/<id>-short/cc_batbuoc.txt`.
- [ ] **Đạt 8/8 Bài Test Âm Học (`qa_audio_test.py` + `QA_Audio_my_test.md` Mode B):**
  1. **Dead Air Test:** Không cắt trúng khoảng lặng đầu file (`slice_max >= -25.0 dBFS`); `silencedetect` (`-45 dB`, `d >= 1.5 s`) trên `mix.wav` = `0` khoảng câm.
  2. **Transient Alignment:** Cắt sát điểm nổ âm chính (`full_max - slice_max <= 3.0 dB`), không cắt mù tại `start: 0.0s`.
  3. **Audibility & Masking:** Hero SFX đạt `-15` đến `-8 dBFS`, Transitions `-18` đến `-10 dBFS`, Support SFX / Accents `-22` đến `-12 dBFS`.
  4. **Timeline Integrity & Drift:** Độ lệch tổng thời lượng `mix.wav` so với `voice.wav` (`0 us` lý tưởng) và `durationInFrames / fps` tối đa **≤ 1 frame**.
  5. **Asset Existence & SHA-256 Parity:** 100% stem tồn tại thực tế; `<id>-short/voice/mix.wav` khớp SHA-256 100% với `remotion-app/public/<id>/mix.wav`.
  6. **Music Bed Anti-Looping:** Mỗi bed là 1 clip dài liên tục, không tile lặp.
  7. **Ambience Signal & Master Loudness:**
     - Mức phát thực tế từng `AMB-xxx`: `eff_pk` từ `-22.0` đến `-15.0 dBFS` và **`eff_mean >= -40.0 dBFS`** (nếu file gốc có gai đỉnh kéo tụt nền, dùng `acompressor`/`alimiter` để nâng thân nền sạch sẽ).
     - Master `mix.wav` đo bằng `ffmpeg ebur128`: **`-16.0` đến `-12.5 LUFS`** (chuẩn `-14.0 LUFS`), True Peak **`<= -1.0 dBTP`** (chuẩn `-1.5 dBTP`), `48,000 Hz` stereo, không clipping (`< -0.5 dBFS`).
  8. **Minh bạch tái sử dụng (Freshness Disclosure):** Liệt kê rõ file nào tải mới, file nào tái sử dụng có chọn lọc (đối chiếu SHA-256 với các short trước) kèm lý do hợp hành động/tông cảnh.

---

### Pillar 7 — Visual QA Stills & Reference Self-Audit (Soi khung hình trước Render)

- [ ] **0 Render `.mp4` nháp:** Toàn bộ quá trình soi lỗi chỉ dùng `npx remotion still` lưu ảnh vào `_tmp/<task-name>/`.
- [ ] **Độ phủ Still QA toàn bộ mạch truyện:** Đã chụp và kiểm tra tận mắt:
  - Chuỗi Hook (`f0`, `f30`, `f90`, `f150`).
  - Toàn bộ điểm chuyển cảnh, điểm ra/vào của nhân vật, tất cả các beat chính (MCU/CU/Medium/Wide), **góc máy sáng tạo / `.glb` hero props**, và xác nhận trực quan **`<CharacterPlane3D />`** (khối sáng–tối cầu/trụ trên mặt/thân từ đèn 3D & `PointLight`, bóng cắt silhouette trên sàn, và che khuất chiều sâu 3D thật phía sau đạo cụ).
  - Chuỗi 4 frame liên tiếp cho các pha hành động nhanh (vung búa, va chạm, bật nhảy, chớp mắt đổi biểu cảm).
- [ ] **Đối chiếu Reference (`references/frames/`):** Đã ghép hoặc soi song song ít nhất 1–2 frame với [`references/frames/`](file:///c:/Projects/cartoon-shorts/claude-animated-shorts/references/frames/) (có thể dùng [`sbs_sheet.py`](file:///c:/Projects/cartoon-shorts/claude-animated-shorts/templates/scripts/sbs_sheet.py)) về độ sáng ngày/hoàng hôn, màu bóng tím dịu (`cool-lavender shade`), khối cel-shading mặt/áo, bụi sáng, độ nét ink và tỷ lệ đầu/người/khung hình 9:16; thực hiện ít nhất 1 vòng tự tinh chỉnh trước khi chốt.

---

### Pillar 8 — 2K Master Delivery, Metadata & Cleanup (Xuất bản 2K Master & Dọn dẹp)

- [ ] **Lệnh Render Chuẩn Đơn Nhất (`render_master.py`):**
  ```powershell
  python "c:\Projects\cartoon-shorts\remotion-app\scripts\render_master.py" `
    --comp <CompId> `
    --dest "c:\Projects\cartoon-shorts\projects\<id>-short\<Name>_2K_nosubs.mp4" `
    --audio "public/<id>/mix.wav" `
    --entry "src/entry_<id>.tsx" `
    --props "src/videos/<id>/props_nosubs.json" `
    --width 1440 --height 2560 --bitrate 30M --concurrency 1
  ```
  *(Bắt buộc bật GPU `--gl=angle --hardware-acceleration=required`, không dùng `--crf`, mux âm thanh AAC 192k với `-af apad -shortest -movflags +faststart`).*
- [ ] **Kiểm định File `.mp4` Thành Phẩm (`ffprobe` + `short_qa.py`):**
  ```powershell
  ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,channels,sample_rate -of json "<path_to_mp4>"
  python "c:\Projects\cartoon-shorts\claude-animated-shorts\templates\scripts\short_qa.py" "<path_to_mp4>" "c:\Projects\cartoon-shorts\_tmp\qa_sweep_<id>"
  ```
  Xác nhận: `1440x2560`, `30/1 fps`, `h264`, bitrate `~30 Mbps`, `aac 48000 Hz stereo`, **0 black frames**, **0 unplanned white flashes**, **0 frozen spans >= 12 f**, và **0 subtitle cứng** trên canvas.
- [ ] **Hồ sơ Đăng tải (`06_METADATA.md`):** Đã tạo `projects/<id>-short/06_METADATA.md` theo đúng chuẩn [`docs/Custom_3_Metadata.md`](file:///c:/Projects/cartoon-shorts/docs/Custom_3_Metadata.md) (Title candidates, Short Description, Hashtags/Tags, Music Search Curation, ghi công CC BY 3.0 nếu có trong `cc_batbuoc.txt`, và trạng thái bản quyền âm thanh).
- [ ] **Vệ sinh & Ghi nhận Bộ nhớ:**
  - `0` file `.mp4` lưu thừa trong `remotion-app/out/`.
  - Đã xóa sạch toàn bộ thư mục tạm kiểm tra của task trong `c:\Projects\cartoon-shorts\_tmp\`.
  - *(Tùy chọn nếu repo đang dùng)* Cập nhật `docs/CURRENT_TASK.md` và `docs/SESSION_LOG.md`.

---

## Mẫu Báo Cáo Đối Chiếu & Danh Sách Cần Sửa (QA Scorecard Template)

Khi người dùng yêu cầu đối chiếu một video theo file này, AI phải trả lời theo đúng cấu trúc dưới đây (chỉ ghi kết luận sau khi đã chạy lệnh & soi ảnh thực tế):

```markdown
# Báo cáo QA — <Tên Dự Án / CompositionId>

- **Chế độ kiểm định:** `Pre-Render QA` | `Final Master QA`
- **Kết luận tổng thể:** `[READY_FOR_2K_RENDER]` | `[DELIVERED_PASS]` | `[NEEDS_FIX]`
- **Thông số đo thực tế:** Thời lượng `XX.XX s` (`XXXX` frames) | Resolution `1440x2560` | Loudness `-XX.XX LUFS / -X.XX dBTP` | TypeScript `0 errors` | Audio QA `8/8 PASS`

## 1. Bảng Điểm 8 Trụ Cột

| Trụ cột | Trạng thái | Điểm đo / Bằng chứng thực tế | Ghi chú thiếu / đạt |
|---|---|---|---|
| 1. Script, Voice & Hook | PASS / FAIL | ... | ... |
| 2. Ánh sáng, Chất liệu PBR, `.glb` & 3D World | PASS / FAIL | ... | ... |
| 3. Nhân vật, Tỉ lệ, Biểu cảm & Vật lý | PASS / FAIL | ... | ... |
| 4. Camera 20/40/40, Góc sáng tạo & Reactive FX | PASS / FAIL | ... | ... |
| 5. WebGL Performance & Code | PASS / FAIL | ... | ... |
| 6. Audio Workflow & 8 Tests | PASS / FAIL | ... | ... |
| 7. Visual QA Stills & Reference Self-Audit | PASS / FAIL | ... | ... |
| 8. 2K Master, Metadata & Cleanup | PASS / FAIL / N/A | ... | ... |

## 2. Những Điểm Còn Thiếu / Cần Chỉnh Sửa (Gap-Fix List)

| Mức độ | Trụ cột | File liên quan | Frame / Timecode | Lỗi / Điểm chưa tối ưu | Hướng sửa đề xuất |
|---|---|---|---|---|---|
| `P0` (Bắt buộc sửa) | ... | `...` | `fXXX` | ... | ... |
| `P1` (Nên nâng cấp) | ... | `...` | `fXXX` | ... | ... |
| `P2` (Tùy chọn tinh chỉnh) | ... | `...` | `fXXX` | ... | ... |

## 3. Đề xuất bước tiếp theo
- (Nếu `[NEEDS_FIX]`: Thực thi lần lượt từ `P0` → `P1`, sau đó chụp still/test lại đúng vùng vừa sửa.)
- (Nếu `[READY_FOR_2K_RENDER]`: Tiến hành chạy `render_master.py` để xuất bản 2K nosub.)
- (Nếu `[DELIVERED_PASS]`: Xóa `_tmp/` nếu còn và sẵn sàng upload cùng `06_METADATA.md`.)
```
