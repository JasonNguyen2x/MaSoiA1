# Ma Sói A1

Game Ma Sói nhiều người chơi chạy trên trình duyệt. Bối cảnh là Làng Gốc Đa, dựng 3D bằng three.js. Server viết bằng Node.js và không cần cài thêm thư viện nào.

## Chạy thử

```bash
node server/index.js          # mặc định cổng 8080, nghe trên mọi địa chỉ (0.0.0.0)
```

- Mở `http://localhost:8080`, nhập tên rồi bấm **Tạo phòng mới**. Gửi mã phòng hoặc link mời cho bạn bè.
- Trong cùng mạng LAN, bạn bè vào bằng địa chỉ `http://<IP máy host>:8080`. Server in sẵn địa chỉ này khi khởi động.
- Muốn thử một mình thì bấm **+ Thêm bot**, hoặc mở thêm tab: mỗi tab là một người chơi riêng.
- Biến môi trường: `PORT` (mặc định 8080), `HOST` (mặc định 0.0.0.0).

**Mic chỉ bật được trên `localhost` hoặc HTTPS.** Trình duyệt chặn mic trên địa chỉ `http://192.168.x.x`. Khi chơi qua mạng, cần đặt server sau HTTPS, ví dụ một domain có chứng chỉ Let's Encrypt, hoặc dùng `tailscale serve`.

## Voice trên 4G và mạng chặn UDP (TURN)

Bình thường voice đi thẳng giữa các máy (WebRTC). Trên 4G (NAT của nhà mạng) hoặc mạng trường/công ty chặn UDP, đường thẳng thường không nối được, nên voice phải đi vòng qua một **TURN server**. TURN chạy được qua TCP/TLS cổng 443, là cổng gần như mạng nào cũng mở.

Trình duyệt lấy danh sách STUN/TURN từ `GET /api/turn`. Mật khẩu TURN chỉ nằm trên server, trình duyệt chỉ nhận credential ngắn hạn (6 giờ). Endpoint này có giới hạn 20 lần/phút mỗi IP để người lạ không dùng ké hạn mức.

**Cách 1: Cloudflare Realtime TURN** (khuyên dùng; Cloudflare tính hạn mức miễn phí 1.000 GB/tháng chung cho TURN và SFU)
1. Vào Cloudflare Dashboard → Realtime → TURN Server → tạo TURN key.
2. Lưu lại **Key ID** và **API token**. Token chỉ hiện một lần lúc tạo.
3. Đặt hai biến môi trường `CF_TURN_KEY_ID` và `CF_TURN_KEY_TOKEN` (trên Vercel: Project → Settings → Environment Variables).

**Cách 2: tự chạy coturn** trên một VPS, cấu hình `use-auth-secret` + `static-auth-secret`, mở cổng 3478 và 443/TLS. Sau đó đặt hai biến:
- `TURN_URLS=turn:turn.ten-mien.com:3478?transport=udp,turns:turn.ten-mien.com:443?transport=tcp`
- `TURN_SECRET=<static-auth-secret>`

Không đặt biến nào thì chỉ có STUN: chạy được trên đa số Wi-Fi nhà, nhưng hay hỏng trên 4G.

**Kiểm tra TURN:** mở game với `?relay=1` trên URL (ví dụ `https://.../?r=ABCD&relay=1`) để ép voice đi qua TURN. Gõ `await MS_DEBUG.voice.routes()` trong console: kết quả `relay/tcp` hoặc `relay/udp` nghĩa là đang đi qua TURN, còn `host/...` hay `srflx/...` là đi thẳng.

Nếu một đường voice rớt (ví dụ điện thoại chuyển từ Wi-Fi sang 4G), client tự dựng lại kết nối, thử tối đa 4 lần.

## Host trên Vercel

Vercel chỉ chạy được **trang web** (`client/`, `shared/`) và **`/api/turn`** (Vercel Function `api/turn.js`). **Không chạy được server game** (`server/index.js`). Server game giữ phòng chơi và đồng hồ lượt trong bộ nhớ, nên cần một tiến trình chạy liên tục. Vercel Functions hiện mới hỗ trợ WebSocket ở dạng beta, kết nối bị cắt theo giới hạn thời gian chạy của function, và mỗi kết nối có thể rơi vào một instance khác nhau.

Cách triển khai:
1. **Vercel:** import thư mục này làm project, Framework để "Other", không cần build. `vercel.json` đã trỏ `/` về `client/index.html`. Đặt biến TURN như mục trên.
2. **Server game:** chạy `node server/index.js` trên một nơi luôn bật: VPS, Render, Fly.io, Railway… Server cần có HTTPS để trình duyệt cho dùng `wss://`.
3. Sửa `client/config.js`: đặt `server: 'wss://<server-game>/ws'`. Để `api: ''` để trang gọi `/api/turn` ngay trên Vercel.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `server/index.js` | HTTP tĩnh + WebSocket `/ws`, quản lý phòng (mã 4 chữ) |
| `server/ws.js` | WebSocket server tối giản (RFC 6455), không dùng thư viện ngoài |
| `server/turn.js` | Cấp STUN/TURN (Cloudflare hoặc coturn) cho `/api/turn` |
| `api/turn.js` | Bản Vercel Function của `/api/turn` |
| `client/config.js` | Địa chỉ server game và API khi trang chạy trên Vercel |
| `server/game.js` | Engine luật chơi. Server giữ vai bí mật và gửi cho mỗi người đúng phần họ được thấy |
| `shared/roles.js` | 25 vai, phe, điều kiện thắng. Dùng chung cho server và trình duyệt |
| `client/` | Giao diện: sảnh chờ, thẻ vai, màn đêm, lượt hành động, chat, voice, cảnh 3D |
| `design/preview/` | Bản dựng thử bối cảnh (độc lập với game) |

## Đã có

- **Phòng chờ:** host tạo phòng, mời bằng mã hoặc link, thêm bot, mời người ra. Chỉnh đội hình (bấm +/−, hoặc tự chia theo số người) và thời gian từng lượt. Chơi được 4–12 người.
- **Thẻ vai:** lật thẻ khi bắt đầu ván. Thẻ nhỏ luôn ở góc màn hình, bấm vào để xem lại.
- **Đêm:** ai không đến lượt sẽ bị **màn đêm che kín toàn bộ màn hình**, không thấy cảnh, danh sách người chơi hay diễn biến. Chỉ người đang đến lượt được mở mắt. Bầy Sói thấy mắt đỏ của nhau và thấy phiếu của cả bầy.
- **Hai chế độ chơi** (chủ phòng chọn trong phòng chờ): **Tiêu chuẩn** và **Artifact**. Ở chế độ Artifact, đầu ván mỗi người nhận ngẫu nhiên một trong 19 lá bài bí mật (danh sách và cách xử lý từng lá ở `shared/roles.js` → `artifacts`). Lá chỉ đánh được lúc bàn bạc buổi sáng; lá vàng có hiệu lực ngay một lần, lá xanh có hiệu lực từ lúc đánh đến hết ván. Chỉ người đánh biết mình đã đánh; kết quả hiện trong "Thông tin riêng". Những gì bị buộc phải làm (Cung Săn, Hồng Ngọc, trao Bùa Hộ Mệnh) mà hết giờ bàn bạc chưa làm thì được chọn ngẫu nhiên. Hết ván, bảng tổng kết cho thấy lá của từng người.
- **Lượt đêm** theo thứ tự của Agrou: Thần Tình Yêu → **Cặp đôi thức dậy** (đêm 1: hai người được ghép biết nhau, có khung chat "Phút hẹn hò" riêng và voice riêng, bấm "Đã hiểu" hoặc tối đa 20 giây) → Tiên Tri → Bầy Sói → Sói Trắng (đêm chẵn) → Bảo Vệ → Phù Thủy → Quạ Đen. Tất cả được xử lý cùng lúc vào bình minh. Lượt của vai đã chết vẫn chạy giả vài giây để không lộ thông tin.
- **Đủ 24 vai chơi được** (+ Trưởng Làng, Người Đã Khuất). Thứ tự đêm: Thần Tình Yêu → Cặp đôi → Sói Sương Mù → Tiên Tri → Thầy Đồng → Gọi hồn → Bầy Sói (Bé Gái được nhìn trộm; đêm sau khi Sói Con chết thì bầy cắn 2 người) → Sói Nguyền (nguyền 1 trong các con mồi) → Sói Trắng → Sói Gây Mê → Bảo Vệ → Người Thuần Thú → Phù Thủy → Sát Thủ → Kẻ Phóng Hỏa → Ninja → Pháp Sư Gọi Hồn → Quạ Đen. Ban ngày: Độc Tài đảo chính lúc bàn bạc, Người Có Tầm Ảnh Hưởng nhận nhiệm vụ, Thợ Pháo nổ khi bị treo, Thầy Đồng nghe được hồn ma. Sát Thủ, Kẻ Phóng Hỏa, Ninja, Sói Trắng thắng khi còn một mình; phe Sói không thắng khi còn Sát Thủ, Kẻ Phóng Hỏa hoặc Ninja sống.
- **Ngày:** công bố người chết (không bầu Trưởng Làng; chỉ Độc Tài đảo chính trúng Sói mới lên làm Trưởng Làng, phiếu tính đôi), bàn bạc có đếm ngược và nút Sẵn sàng, bỏ phiếu treo cổ hai vòng: vòng 1 buộc tội, có thể bỏ phiếu trắng, khi quá bán số người còn sống đã bầu cho một người (không tính phiếu trắng) thì người nhiều phiếu nhất bị buộc tội, hòa thì không ai (người bị Quạ đánh dấu có sẵn +2 phiếu); người bị buộc tội nói lời trăng trối; vòng 2 cả làng (trừ người bị buộc tội) bỏ phiếu Treo/Tha, phải quá bán số người còn sống (kể cả người bị buộc tội, mỗi người một phiếu) chọn Treo mới bị treo, không bỏ phiếu tính như Tha. Thợ Săn được bắn khi chết. Trưởng Làng chết thì chọn người kế nhiệm. Cặp đôi chết theo nhau.
- **Thắng/thua:** Phe Làng, Phe Sói, Sói Trắng, Thiên Thần, Cặp đôi, Hòa.
- **Voice (WebRTC):** mic theo luật chơi.
  - Ban ngày: người sống nghe nhau.
  - Ban đêm: chỉ bầy Sói nghe nhau, và chỉ trong lượt của Sói.
  - Người chết nghe được tất cả, nhưng người sống không nghe được người chết.
  - Danh sách người chơi có chấm báo ai đang nói.
- **Chat chữ:** ban ngày cả làng chat chung, người chết có kênh hồn ma riêng. **Ban đêm không ai được chat**, trừ bầy Sói còn sống trong lượt của Sói: khi đó mở khung **Hang Sói** riêng. Server chỉ gửi tin nhắn Hang Sói tới bầy Sói còn sống, nên các vai khác, kể cả hồn ma, không bao giờ nhận được. Mỗi đêm Hang Sói bắt đầu trống, và voice ban đêm cũng chỉ trong bầy.
- **Giữ bí mật vai:** người chết (bị cắn, bị treo cổ, trúng độc…) không bị lộ vai cho ai, kể cả các hồn ma khác. Người chết ban đêm chỉ được báo "qua đời trong đêm", không nói nguyên nhân, vì nguyên nhân có thể lộ vai (trúng độc là có Phù Thủy, bị Sói Trắng hạ là nạn nhân là Sói, chết theo người yêu là lộ cặp đôi). Mỗi người chỉ thấy vai của mình, bầy Sói thấy nhau. Hết ván mới lật toàn bộ vai và nguyên nhân chết. Hồn ma xem cảnh đen trắng.
- **Âm thanh** tự tổng hợp bằng Web Audio, không cần file âm thanh: tiếng sói hú khi bầy Sói thức (cả làng đều nghe; dùng file ghi âm `client/audio/wolf-howl.mp3`, tải không được thì phát bản tổng hợp), tiếng cồng và dế kêu khi đêm xuống, chuông chùa và chim hót lúc bình minh, chuông báo tử khi có người chết, tiếng đàn cho cặp đôi, tiếng báo tới lượt, tiếng tích tắc 5 giây cuối, tiếng lật thẻ, nhạc kết thúc. Nút Âm thanh Bật/Tắt ở thanh trên cùng.
- **Nhạc nền:** 9 bản nhạc không lời tạo bằng **ACE-Step 1.5** (giấy phép MIT) trong `client/audio/music/`, đều mp3 112 kbps, chuẩn hóa -16 LUFS:
  - **Lặp liền mạch** (nối đuôi vào đầu 3 giây): `lobby` (vào làng, phòng chờ: dân gian Việt chậm, đàn bầu, đàn tranh, sáo trúc), `day` (ban ngày: tươi sáng, mõ), `vote` (bỏ phiếu, lời trăng trối: kịch tính), `night` (ban đêm: ambient tối, phát nhỏ để vẫn nghe rõ tiếng dế và sói hú).
  - **Phát một lần** (làm nhỏ dần ở cuối): `reveal` (lật thẻ vai), `love` (chỉ hai người trong cặp đôi nghe ở lượt của họ), `win_village`, `win_wolves`, `win_other` (màn kết quả theo phe thắng; Cặp đôi, Thiên Thần, phe độc lập, hòa dùng `win_other`).
  - Không tải được file thì game tự phát bản nhạc tạo bằng code (với lobby, day, vote) hoặc im lặng. Tạo lại bằng `../.tools/masoi-music/gen_tracks.py` và `make_loops.py` (chạy trong môi trường của `../.tools/ACE-Step-1.5`). Nút Nhạc Bật/Tắt riêng với nút Âm thanh.
- **Đồ họa Cao/Thấp** cho máy yếu (DX10). Đổi được tiếng Việt/English.
- Tải lại trang hoặc rớt mạng thì tự vào lại đúng ghế cũ.

## Chưa có

- Thêm vai mới ngoài 23 vai hiện có, chỉnh cân bằng sau khi chơi thử thật.
- Chọn nơi chạy server game và chuyển engine nếu cần (Cloudflare Durable Objects hoặc VPS).

