/* Ma Sói A1 — client: home, lobby, role cards, night veil, prompts, chat, voice, 3D scene. */
{
const $ = s => document.querySelector(s);
const D = window.MS_DATA, ROLE = Object.fromEntries(D.roles.map(r => [r.id, r]));
const store = {get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} }};
// per-tab session (sessionStorage): a reload resumes the seat, a second tab is a second player
const sess = {get(k, d) { try { const v = sessionStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }, del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }};
let lang = store.get('ms_lang', 'vi');
// graphics: the player's own choice wins; otherwise phones, tablets and low-memory devices start on Low
const autoLow = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 600 || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
const low = store.get('ms_low', autoLow ? '1' : '0') === '1';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] == null ? '' : o[k]);

const L = {
 vi: {hT: 'Vào làng', nameL: 'Tên của bạn', namePh: 'Ví dụ: Long', create: 'Tạo phòng mới', orT: 'hoặc vào phòng của bạn bè', join: 'Vào phòng', codeL: 'Mã phòng', copy: 'Sao chép link mời', copied: 'Đã sao chép link mời',
  plT: 'Người chơi', compT: 'Đội hình', infoAll: 'Xem giải thích các vai', infoNone: 'Ẩn giải thích', infoBtn: 'Giải thích vai {x}', solo: 'Độc lập', auto: 'Tự chia theo số người', bot: '+ Thêm bot', start: 'Bắt đầu ván', waitHost: 'Đang chờ chủ phòng bắt đầu…', stepSec: 'Giây mỗi lượt đêm', debateSec: 'Giây bàn bạc', voteSec: 'Giây bỏ phiếu', lastSec: 'Giây nói lời cuối',
  lwMeH: 'Lời cuối của bạn', lwMe: 'Bạn bị buộc tội với quá bán phiếu. Nói xong, cả làng sẽ bỏ phiếu lại xem có treo cổ bạn không. Mic của bạn đang mở cho cả làng nghe, mic của mọi người khác đã bị khóa. Hãy nói lời cuối!', lwOther: '{x} đang nói lời trăng trối, sau đó cả làng bỏ phiếu lại xem có treo cổ hay không. Mic của bạn tạm khóa, bạn vẫn chat được.', lwGhost: '{x} đang nói lời trăng trối, sau đó cả làng bỏ phiếu lại xem có treo cổ hay không. Hồn ma vẫn nói chuyện được với nhau, người sống không nghe thấy.', lwDone: 'Nói xong', lwMic: 'Bật mic để nói', micLocked: 'Mic bị khóa',
  later: 'Chưa chơi được (đang làm): {x}.', host: 'Chủ phòng', botTag: 'Bot', you: 'Bạn', offline: 'mất kết nối', kick: 'Mời ra', mayorTag: 'Trưởng Làng', loverTag: 'Cặp đôi', readyTag: 'Sẵn sàng',
  err: {noroom: 'Không tìm thấy phòng này.', started: 'Ván đã bắt đầu, chờ ván sau nhé.', full: 'Phòng đã đủ 12 người.', min: 'Cần ít nhất 4 người (có thể thêm bot).', count: 'Tổng số vai phải bằng số người chơi.', wolf: 'Cần ít nhất 1 Sói.', sleep: 'Bạn đang ngủ, không nói được.', night: 'Ban đêm cả làng ngủ, không được chat.', expired: 'Phiên cũ đã hết hạn.', name: 'Nhập tên trước đã.', code: 'Nhập mã phòng 4 chữ.'},
  conn: 'Mất kết nối, đang nối lại…', mic: 'Không bật được mic. Trình duyệt chặn, hoặc trang không chạy trên HTTPS/localhost.', kicked: 'Bạn đã bị mời ra khỏi phòng.',
  night: 'Đêm', day: 'Ngày', reveal: 'Nhận vai', end: 'Kết thúc', lobby: 'Phòng chờ',
  step: {confirm: 'Bỏ phiếu lại', seance: 'Gọi hồn', lastwords: 'Lời trăng trối', soiden: 'Sói Nguyền', suong: 'Sói Sương Mù', dong: 'Thầy Đồng', gayme: 'Sói Gây Mê', thu: 'Người Thuần Thú', sat: 'Sát Thủ', lua: 'Kẻ Phóng Hỏa', ninja: 'Ninja', goi: 'Pháp Sư Gọi Hồn', lovers: 'Cặp đôi', cup: 'Thần Tình Yêu', tien: 'Tiên Tri', soi: 'Bầy Sói', trang: 'Sói Trắng', bao: 'Bảo Vệ', phu: 'Phù Thủy', qua: 'Quạ Đen', dawn: 'Bình minh', mayor: 'Bầu Trưởng Làng', debate: 'Bàn bạc', vote: 'Bỏ phiếu treo cổ', verdict: 'Phán quyết', hunter: 'Thợ Săn nổ súng', successor: 'Chọn Trưởng Làng mới'},
  asleep: 'Bạn đang ngủ', awake: '{x} đang thức…', nightN: 'Đêm {n}',
  pr: {soi2: ['Trả thù cho Sói Con', 'Sói Con đã chết. Đêm nay cả bầy được cắn 2 người: mỗi Sói chọn 2 con mồi, 2 người nhiều phiếu nhất bị cắn.'], soiden: ['Lời nguyền', ''], suong: ['Phủ sương', 'Người này sẽ hiện là Dân Làng nếu Tiên Tri soi đêm nay.'], dong: ['Gọi hồn', 'Chọn một hồn ma để nói chuyện riêng đêm nay bằng chat và mic. Bạn không biết vai thật của họ, họ có thể nói thật hoặc nói dối. Gọi lại người cũ cũng được.'],
   gayme: ['Gây mê', 'Người này mất năng lực vào đêm kế tiếp.'], thu: ['Thả linh thú', 'Nếu Sói cắn người này, linh thú chết thay (chỉ một lần).'],
   sat: ['Ám sát', 'Chọn một người để giết đêm nay.'], ninja: ['Cấy độc', 'Người này sẽ chết sau hai đêm nữa.'], goi: ['Gọi hồn sống lại', 'Chỉ một lần trong ván: chọn một người đã khuất để hồi sinh.'],
   lua: ['Tưới dầu hay châm lửa', ''], peek: ['Nhìn trộm', 'Bầy Sói đang thức. Hé mắt thì thấy một con Sói, nhưng có thể bị bắt gặp.'], blocked: ['Bạn bị gây mê', 'Đêm nay bạn không dùng được năng lực.'],
   coup: ['Đảo chính', 'Một lần trong ván: tự tay xử một người. Trúng phe Sói thì bạn lên làm Trưởng Làng, sai thì bạn chết theo.'],
   cup: ['Ghép đôi', 'Chọn 2 người sẽ sống chết có nhau.'], tien: ['Soi một người', 'Chọn một người để xem họ là Dân hay Sói.'], soi: ['Chọn con mồi', 'Cả bầy cùng chọn, người nhiều phiếu nhất bị cắn. Có thể đổi ý tới khi hết giờ.'],
   trang: ['Phản bầy', 'Hạ một Sói, hoặc bỏ qua.'], bao: ['Canh gác', 'Chọn người được che chắn đêm nay. Không được trùng đêm trước.'], phu: ['Pha thuốc', ''], qua: ['Đánh dấu', 'Người này mang sẵn 2 phiếu sáng mai. Có thể bỏ qua.'],
   hunter: ['Nổ súng', 'Bạn đã gục ngã. Chọn một người mang theo.'], successor: ['Người kế nhiệm', 'Chọn Trưởng Làng mới.'], mayor: ['Bầu Trưởng Làng', 'Bấm tên để bầu, đổi ý được tới khi hết giờ.'],
   vote: ['Buộc tội ai?', 'Khi quá bán số người còn sống đã bầu cho một người (không tính phiếu trắng), ít nhất {need}/{total} người, thì người nhiều phiếu nhất bị đưa lên giá treo. Hòa phiếu thì không ai. Có thể bỏ phiếu trắng. Đã bầu: {cast}/{total} người. Phiếu Trưởng Làng tính đôi, người bị Quạ Đen đánh dấu có sẵn 2 phiếu.'], debate: ['Bàn bạc', 'Thảo luận đi! Bấm “Sẵn sàng” nếu muốn bỏ phiếu sớm.']},
  curseTxt2: 'Đêm nay bầy Sói trả thù cho Sói Con và cắn {x}. Bạn có thể nguyền một trong hai người thành Ma Sói (chỉ một lần trong ván), người còn lại vẫn chết.', curseOne: 'Nguyền {x}',
  curseTxt: 'Bầy Sói vừa chọn {x}. Nguyền {x} thành Ma Sói (chỉ một lần trong ván), hay để bầy cắn chết?', curseNone: 'Đêm nay bầy Sói không cắn ai, không có ai để nguyền.', curseBtn: 'Nguyền thành Sói', curseNo: 'Để bầy cắn', curseOk: 'Đã hiểu',
  peekBtn: 'Hé mắt nhìn trộm', sleepBtn: 'Nhắm mắt ngủ tiếp', infect: 'Lây nhiễm thay vì giết (1 lần)', douse: 'Tưới dầu một người:', ignite: 'Châm lửa ({n} người đã bị tưới)', marked: 'Đã cấy độc: {x}', coupBtn: 'Đảo chính',
  bitten: 'Đêm nay Sói cắn: {x}.', noBite: 'Đêm nay không ai bị cắn.', confirm: 'Xác nhận', skip: 'Bỏ qua', save: 'Cứu {x}', poison: 'Đầu độc (chọn người):', noPotion: 'Bạn đã dùng hết thuốc.', ready: 'Sẵn sàng bỏ phiếu',
  done: 'Đã chọn, chờ người khác…', packVotes: 'Phiếu của bầy',
  log: {night: 'Đêm {n} buông xuống.', day: 'Trời sáng, ngày {n}.', death: '{x} đã chết ({r}). Vai: {role}.', deathHidden: '{x} đã chết ({r}).', quiet: 'Đêm qua không ai chết.', mayor: '{x} là Trưởng Làng.', hang: '{x} bị treo cổ.', nohang: 'Chưa quá bán số người còn sống bầu cho ai: hôm nay làng không treo ai.', tie: 'Hòa phiếu ở vị trí cao nhất: hôm nay làng không treo ai.', shot: '{a} nổ súng vào {b}.', accused: 'Quá bán người còn sống đã bầu ({c}/{t} người): {x} nhiều phiếu nhất ({v} phiếu) và bị buộc tội. {x} được nói lời trăng trối, rồi cả làng bỏ phiếu lại.', spare: 'Cả làng bỏ phiếu lại và tha cho {x} (chỉ {v}/{t} phiếu treo).',
   revive: '{x} đã được gọi hồn sống lại!', beast: 'Đêm qua một linh thú đã hy sinh để cứu người.', boom: '{x} là Thợ Pháo: pháo nổ tung!', coupOk: '{a} đảo chính và xử {b}: đúng là Sói! {a} lên làm Trưởng Làng.', coupFail: '{a} đảo chính và xử {b}, nhưng {b} không phải Sói. {a} phải đền mạng.'},
  reason: {caught: 'bị Sói bắt gặp', sat: 'bị ám sát', fire: 'chết cháy', ninja: 'trúng độc ninja', coup: 'bị xử trong cuộc đảo chính', boom: 'trúng pháo', night: 'qua đời trong đêm', kill: 'bị Sói cắn', white: 'bị Sói Trắng hạ', poison: 'trúng độc', love: 'chết theo người yêu', hunt: 'trúng đạn Thợ Săn', vote: 'bị treo cổ'},
  win: {sat: 'Sát Thủ thắng một mình!', lua: 'Kẻ Phóng Hỏa thắng một mình!', ninja: 'Ninja thắng một mình!', village: 'Phe Làng chiến thắng!', wolves: 'Phe Sói chiến thắng!', trang: 'Sói Trắng thắng một mình!', than: 'Thiên Thần chiến thắng!', lovers: 'Cặp đôi chiến thắng!', draw: 'Hòa: tất cả đều đã chết.'},
  seanceT: 'Gọi hồn', seanceS: 'Chỉ Thầy Đồng và hồn ma được gọi đọc được.', seancePh: 'Nói gì đó…', seanceEmpty: 'Chưa ai lên tiếng.', seanceWith: 'Đang nói chuyện với: {x}',
  seanceMe: 'Bạn đang nói chuyện riêng với hồn {x}. Không ai khác nghe thấy. Họ có thể nói thật hoặc nói dối.', seanceGhost: 'Thầy Đồng {x} đang gọi hồn bạn lên nói chuyện. Chỉ hai người nghe thấy nhau.', seanceEnd: 'Kết thúc gọi hồn',
  loveT: 'Phút hẹn hò', loveS: 'Chỉ hai bạn đọc được. Không ai khác thấy.', lovePh: 'Nói gì với người ấy…', loveEmpty: 'Chào người ấy một câu đi.', loveWith: 'Người ấy: {x}',
  loveH: 'Mũi tên Thần Tình Yêu', loveTxt: 'Bạn và {x} đã bị ghép đôi. Hai bạn sống chết có nhau: một người chết, người kia chết theo. Nếu cuối ván chỉ còn hai bạn sống sót, cả hai cùng thắng, kể cả khi khác phe.', loveOk: 'Đã hiểu', loveWait: 'Đang chờ người ấy…',
  sndOn: 'Âm thanh: Bật', sndOff: 'Âm thanh: Tắt', musOn: 'Nhạc: Bật', musOff: 'Nhạc: Tắt',
  denT: 'Hang Sói', denS: 'Chỉ bầy Sói đọc được. Dân làng và hồn ma không thấy.', denPh: 'Bàn với bầy…', denEmpty: 'Chưa ai lên tiếng. Bàn xem đêm nay cắn ai.', denPack: 'Trong hang: {x}',
  nightLock: 'Ban đêm cả làng ngủ, không được chat.',
  coupleWon: '{a} và {b}', loverTag2: 'Cặp đôi',
  loveThird: 'Hai bạn ở hai phe khác nhau, nên giờ là phe thứ ba: không còn thắng cùng phe cũ, thắng khi chỉ còn hai bạn và nhiều nhất một người khác.',
  info: {revenge: 'Sói Con đã chết: đêm sau cả bầy được cắn 2 người.', third: 'Cặp đôi khác phe: hai bạn là phe thứ ba, thắng khi chỉ còn hai bạn và nhiều nhất một người khác.', seer: '{x} là {role}.', seerW: 'Tiên Tri: {x} là Sói.', seerV: 'Tiên Tri: {x} là Dân.', lover: 'Bạn và {x} là một cặp đôi.', medium: 'Hồn {x} cho biết: họ là {role}.', peek: 'Bạn nhìn trộm thấy {x} là Sói.', caught: 'Bầy Sói bắt gặp {x} đang nhìn trộm.',
   infected: 'Sói Nguyền đã nguyền rủa bạn: từ giờ bạn là Ma Sói.', mission: 'Nhiệm vụ hôm nay: khiến {x} bị treo cổ.', missionOk: 'Nhiệm vụ hoàn thành: phiếu ngày mai của bạn tính đôi.', revived: 'Bạn đã được gọi hồn sống lại.'}, secret: 'Thông tin riêng', pack: 'Bầy của bạn: {x}',
  peek: 'Bấm để xem', revealHint: 'Bấm để đóng. Chỉ mình bạn thấy thẻ này.', micOn: 'Mic bật', micOff: 'Mic tắt', sideT: 'Dân làng', tabLog: 'Diễn biến', tabChat: 'Trò chuyện', chatPh: 'Nhắn gì đó…', send: 'Gửi',
  gfxHi: 'Đồ họa: Cao', gfxLo: 'Đồ họa: Thấp', leave: 'Rời phòng', skipBtn: 'Bỏ qua lượt', again: 'Về phòng chờ', endWait: 'Chờ chủ phòng mở ván mới.', ch: {wolf: 'Sói', dead: 'Hồn ma'}},
 en: {hT: 'Enter the village', nameL: 'Your name', namePh: 'e.g. Long', create: 'Create a room', orT: 'or join a friend’s room', join: 'Join', codeL: 'Room code', copy: 'Copy invite link', copied: 'Invite link copied',
  plT: 'Players', compT: 'Line-up', infoAll: 'Explain all roles', infoNone: 'Hide explanations', infoBtn: 'Explain the {x}', solo: 'Solo', auto: 'Auto line-up for player count', bot: '+ Add bot', start: 'Start game', waitHost: 'Waiting for the host to start…', stepSec: 'Seconds per night turn', debateSec: 'Debate seconds', voteSec: 'Vote seconds', lastSec: 'Last-words seconds',
  lwMeH: 'Your last words', lwMe: 'You were accused by a majority. After you speak, the village votes again on whether to hang you. Your mic is open for everyone; every other mic is locked. Say your last words!', lwOther: '{x} is speaking their last words; then the village votes again on the hanging. Your mic is locked for now; you can still chat.', lwGhost: '{x} is speaking their last words; then the village votes again on the hanging. Ghosts can still talk to each other; the living cannot hear them.', lwDone: 'Done speaking', lwMic: 'Turn on mic to speak', micLocked: 'Mic locked',
  later: 'Not playable yet (in progress): {x}.', host: 'Host', botTag: 'Bot', you: 'You', offline: 'offline', kick: 'Remove', mayorTag: 'Mayor', loverTag: 'Lover', readyTag: 'Ready',
  err: {noroom: 'No room with that code.', started: 'The game has started; wait for the next one.', full: 'The room is full (12).', min: 'At least 4 players needed (bots count).', count: 'Role total must equal player count.', wolf: 'At least one wolf needed.', sleep: 'You are asleep and cannot talk.', night: 'The village sleeps at night: no chatting.', expired: 'Your old session expired.', name: 'Enter a name first.', code: 'Enter the 4-letter room code.'},
  conn: 'Connection lost, reconnecting…', mic: 'Could not turn on the mic. The browser blocked it, or the page is not on HTTPS/localhost.', kicked: 'You were removed from the room.',
  night: 'Night', day: 'Day', reveal: 'Your role', end: 'Game over', lobby: 'Lobby',
  step: {confirm: 'Vote again', seance: 'Séance', lastwords: 'Last words', soiden: 'Cursed Wolf', suong: 'Mist Wolf', dong: 'Medium', gayme: 'Anaesthetist Wolf', thu: 'Tamer', sat: 'Assassin', lua: 'Pyromaniac', ninja: 'Ninja', goi: 'Necromancer', lovers: 'The lovers', cup: 'Cupid', tien: 'Seer', soi: 'Werewolves', trang: 'White Wolf', bao: 'Guard', phu: 'Witch', qua: 'Raven', dawn: 'Dawn', mayor: 'Mayor election', debate: 'Debate', vote: 'Hanging vote', verdict: 'Verdict', hunter: 'Hunter’s shot', successor: 'New Mayor'},
  asleep: 'You are asleep', awake: '{x} is awake…', nightN: 'Night {n}',
  pr: {soi2: ['Avenge the Wolf Cub', 'The Wolf Cub is dead. Tonight the pack bites two: each wolf picks 2 victims, the 2 with the most votes are bitten.'], soiden: ['The curse', ''], suong: ['Shroud', 'If the Seer reads this player tonight, they show as a Villager.'], dong: ['Call a spirit', 'Pick a ghost to talk with privately tonight, by chat and mic. You will not learn their true role; they may tell the truth or lie. Calling the same ghost again is allowed.'],
   gayme: ['Sedate', 'This player loses their power next night.'], thu: ['Send the spirit beast', 'If wolves bite this player, the beast dies instead (once).'],
   sat: ['Assassinate', 'Pick a player to kill tonight.'], ninja: ['Poison', 'This player dies two nights from now.'], goi: ['Raise the dead', 'Once per game: bring a dead player back to life.'],
   lua: ['Douse or ignite', ''], peek: ['Peek', 'The wolves are awake. Peek to see one wolf, but you may be caught.'], blocked: ['You are sedated', 'You cannot use your power tonight.'],
   coup: ['Coup', 'Once per game: execute someone yourself. Hit a wolf and become Mayor; miss and you die too.'],
   cup: ['Bind two lovers', 'Pick 2 players who live and die together.'], tien: ['Read a soul', 'Pick a player to see whether they are a villager or a wolf.'], soi: ['Choose the prey', 'The pack votes; most votes is bitten. You can change until time runs out.'],
   trang: ['Turn on the pack', 'Kill a wolf, or pass.'], bao: ['Keep watch', 'Pick who to shield tonight. Not the same as last night.'], phu: ['Brew', ''], qua: ['Mark', 'They start tomorrow’s vote with 2. You may pass.'],
   hunter: ['Last shot', 'You have fallen. Take someone with you.'], successor: ['Successor', 'Choose the new Mayor.'], mayor: ['Elect the Mayor', 'Tap a name to vote; you can change until time runs out.'],
   vote: ['Who is accused?', 'Once more than half of the living players have voted for someone (blank votes not counted), at least {need}/{total}, the player with the most votes goes to the gallows. A tie sends nobody. You may cast a blank vote. Cast so far: {cast}/{total}. The Mayor’s vote counts double; the Raven’s mark starts on 2.'], debate: ['Debate', 'Talk it out! Tap “Ready” to vote early.']},
  curseTxt2: 'Tonight the pack avenges the Wolf Cub and bites {x}. You may curse one of them into a Werewolf (once per game); the other still dies.', curseOne: 'Curse {x}',
  curseTxt: 'The pack chose {x}. Curse {x} into a Werewolf (once per game), or let the pack kill them?', curseNone: 'The pack bit nobody tonight: there is no one to curse.', curseBtn: 'Curse into a wolf', curseNo: 'Let the pack bite', curseOk: 'Got it',
  peekBtn: 'Peek', sleepBtn: 'Keep sleeping', infect: 'Infect instead of kill (once)', douse: 'Douse a player:', ignite: 'Ignite ({n} doused)', marked: 'Poisoned: {x}', coupBtn: 'Coup',
  bitten: 'Tonight the wolves bit: {x}.', noBite: 'Nobody was bitten tonight.', confirm: 'Confirm', skip: 'Pass', save: 'Save {x}', poison: 'Poison (pick a player):', noPotion: 'You have no potions left.', ready: 'Ready to vote',
  done: 'Chosen, waiting for the others…', packVotes: 'Pack votes',
  log: {night: 'Night {n} falls.', day: 'Day {n} breaks.', death: '{x} died ({r}). Role: {role}.', deathHidden: '{x} died ({r}).', quiet: 'Nobody died last night.', mayor: '{x} is the Mayor.', hang: '{x} was hanged.', nohang: 'Fewer than half of the living voted for anyone: the village hangs nobody today.', tie: 'A tie for the most votes: the village hangs nobody today.', shot: '{a} shot {b}.', accused: 'A majority of the living voted ({c}/{t} players): {x} had the most ({v}) and is accused. {x} may speak last words, then the village votes again.', spare: 'The village voted again and spared {x} (only {v}/{t} votes to hang).',
   revive: '{x} was raised from the dead!', beast: 'Last night a spirit beast gave its life to save someone.', boom: '{x} was the Blaster: the fireworks go off!', coupOk: '{a} seized power and executed {b}: a wolf! {a} becomes Mayor.', coupFail: '{a} seized power and executed {b}, who was no wolf. {a} pays with their life.'},
  reason: {caught: 'caught by the wolves', sat: 'assassinated', fire: 'burned', ninja: 'ninja poison', coup: 'executed in a coup', boom: 'caught in the blast', night: 'in the night', kill: 'bitten by wolves', white: 'slain by the White Wolf', poison: 'poisoned', love: 'of heartbreak', hunt: 'shot by the Hunter', vote: 'hanged'},
  win: {sat: 'The Assassin wins alone!', lua: 'The Pyromaniac wins alone!', ninja: 'The Ninja wins alone!', village: 'The Village wins!', wolves: 'The Werewolves win!', trang: 'The White Wolf wins alone!', than: 'The Angel wins!', lovers: 'The Lovers win!', draw: 'Draw: everyone is dead.'},
  seanceT: 'Séance', seanceS: 'Only the Medium and the called ghost can read this.', seancePh: 'Say something…', seanceEmpty: 'Nobody has spoken yet.', seanceWith: 'Talking with: {x}',
  seanceMe: 'You are talking privately with the ghost of {x}. Nobody else can hear. They may tell the truth or lie.', seanceGhost: 'The Medium {x} is calling your spirit to talk. Only the two of you can hear each other.', seanceEnd: 'End the séance',
  loveT: 'Lovers’ moment', loveS: 'Only the two of you can read this.', lovePh: 'Say something to your love…', loveEmpty: 'Say hello to your love.', loveWith: 'Your love: {x}',
  loveH: 'Cupid’s arrow', loveTxt: 'You and {x} are now lovers. You live and die together: if one dies, so does the other. If you two are the last alive, you both win, even across teams.', loveOk: 'Got it', loveWait: 'Waiting for your love…',
  sndOn: 'Sound: On', sndOff: 'Sound: Off', musOn: 'Music: On', musOff: 'Music: Off',
  denT: 'Wolf den', denS: 'Only the pack can read this. Villagers and ghosts cannot.', denPh: 'Plot with the pack…', denEmpty: 'Nobody has spoken yet. Decide who to bite tonight.', denPack: 'In the den: {x}',
  nightLock: 'The village sleeps at night: no chatting.',
  coupleWon: '{a} and {b}', loverTag2: 'Lovers',
  loveThird: 'You two come from different sides, so you are now a third team: you no longer win with your old side, once at most one other player is left.',
  info: {revenge: 'The Wolf Cub is dead: next night the pack bites two victims.', third: 'Cross-side lovers: you are a third team and win once at most one other player is left.', seer: '{x} is the {role}.', seerW: 'Seer: {x} is a wolf.', seerV: 'Seer: {x} is a villager.', lover: 'You and {x} are lovers.', medium: 'The spirit of {x} says: they were the {role}.', peek: 'You peeked: {x} is a wolf.', caught: 'The pack caught {x} peeking.',
   infected: 'The Cursed Wolf cursed you: you are now a Werewolf.', mission: 'Today\'s mission: get {x} hanged.', missionOk: 'Mission done: your vote counts double tomorrow.', revived: 'You were raised from the dead.'}, secret: 'Private info', pack: 'Your pack: {x}',
  peek: 'Tap to view', revealHint: 'Tap to close. Only you can see this card.', micOn: 'Mic on', micOff: 'Mic off', sideT: 'Villagers', tabLog: 'Story', tabChat: 'Chat', chatPh: 'Say something…', send: 'Send',
  gfxHi: 'Graphics: High', gfxLo: 'Graphics: Low', leave: 'Leave', skipBtn: 'Skip turn', again: 'Back to lobby', endWait: 'Waiting for the host to open a new game.', ch: {wolf: 'Wolves', dead: 'Ghosts'}}
};
/* Artifact mode strings ({c} = a card name, {x}/{y} = players, {role} = a role) */
Object.assign(L.vi, {votesT: 'Phiếu đã bầu', unvote: 'Bỏ vote', blank: 'Phiếu trắng', cfT: 'Treo cổ {x}?', cfTxt: 'Cả làng bỏ phiếu lại sau lời trăng trối. Cần quá bán số người còn sống: ít nhất {need}/{total} người chọn "Treo cổ" thì {x} mới bị treo. Không bỏ phiếu tính như tha.', cfYes: 'Treo cổ', cfNo: 'Tha', cfCount: 'Treo: {y} · Tha: {n} · cần {need}/{total}', cfMe: 'Cả làng đang bỏ phiếu lại xem có treo cổ bạn không. Bạn không được bỏ phiếu lượt này.', cfWatch: 'Cả làng đang bỏ phiếu lại xem có treo cổ {x} không.'});
Object.assign(L.en, {votesT: 'Votes so far', unvote: 'Remove vote', blank: 'Blank vote', cfT: 'Hang {x}?', cfTxt: 'After the last words the village votes again. More than half of the living must choose "Hang": at least {need}/{total} players, and {x} hangs. Not voting counts as spare.', cfYes: 'Hang', cfNo: 'Spare', cfCount: 'Hang: {y} · Spare: {n} · need {need}/{total}', cfMe: 'The village is voting again on whether to hang you. You do not vote this round.', cfWatch: 'The village is voting again on whether to hang {x}.'});
Object.assign(L.vi, {modeT: 'Chế độ chơi', artListT: 'Các lá Artifact', artYellow: 'Vàng', artGreen: 'Xanh lá', artMine: 'Artifact của bạn',
  artSt: {ready: 'Chưa dùng', active: 'Đang có hiệu lực', used: 'Đã dùng', denied: 'Đã bị hủy'}, artPlay: 'Đánh lá này', artHint: 'Chỉ đánh được lúc bàn bạc buổi sáng. Cả làng sẽ thấy bạn đánh lá nào trên bảng Diễn biến, nhưng không biết bạn dùng lên ai và kết quả ra sao.',
  artRod: 'Bạn đã chết: dùng Gậy Tái Sinh để quay lại cuộc chơi.', artForcedH: 'Bạn bị buộc lật Artifact', artForced: 'Hồng Ngọc Định Mệnh buộc bạn đánh lá này ngay. Hết giờ bàn bạc sẽ chọn ngẫu nhiên.',
  artBowH: 'Cung Săn nhắm vào bạn', artBow: 'Có người đã bắn Cung Săn vào bạn. Bạn phải chọn một người khác bị loại. Hết giờ bàn bạc sẽ chọn ngẫu nhiên.', artBowBtn: 'Loại người này',
  artPassH: 'Trao Bùa Hộ Mệnh', artPass: 'Bạn phải trao bùa cho một người chưa từng giữ. Hết giờ bàn bạc sẽ trao ngẫu nhiên.', artPassBtn: 'Trao bùa',
  artShieldH: 'Khiên Hộ Vệ', artShield: 'Chọn người được che chắn khỏi Sói đêm nay (không trùng đêm trước).', artShieldBtn: 'Che chắn', artShieldNow: 'Đêm nay che chắn: {x}',
  artAmulet: 'Bạn đang giữ Bùa Hộ Mệnh.', artPick: 'Chọn {n} người (theo thứ tự bấm).', artExtra: 'Năng lực thêm: {x}', artClaw: 'Bạn thuộc phe Sói (Móng Vuốt).'});
Object.assign(L.en, {modeT: 'Game mode', artListT: 'The Artifact cards', artYellow: 'Yellow', artGreen: 'Green', artMine: 'Your artifact',
  artSt: {ready: 'Unused', active: 'In effect', used: 'Used', denied: 'Cancelled'}, artPlay: 'Play this card', artHint: 'Playable only during the morning debate. The story board shows everyone which card you played, but not on whom or what it revealed.',
  artRod: 'You are dead: use the Rod of Reincarnation to come back.', artForcedH: 'You are forced to play your artifact', artForced: 'The Ruby of Kismet forces you to play this card now. When the debate ends it is played at random.',
  artBowH: 'The Bow is aimed at you', artBow: 'Someone drew the Bow of Hunting on you. You must choose someone else to eliminate. When the debate ends a random player is chosen.', artBowBtn: 'Eliminate',
  artPassH: 'Pass the Amulet', artPass: 'You must pass the amulet to someone who never held it. When the debate ends it goes to someone at random.', artPassBtn: 'Pass the amulet',
  artShieldH: 'Shield of the Bodyguard', artShield: 'Pick who is shielded from the wolves tonight (not the same as last night).', artShieldBtn: 'Shield', artShieldNow: 'Shielded tonight: {x}',
  artAmulet: 'You hold the Amulet of Protection.', artPick: 'Pick {n} (in the order you tap).', artExtra: 'Extra power: {x}', artClaw: 'You are on the wolf side (Claw).'});
Object.assign(L.vi.info, {artOn: '{c} đã có hiệu lực.', ringY: 'Nhẫn Chân Lý: {x} là phe Sói.', ringN: 'Nhẫn Chân Lý: {x} không phải phe Sói.', staff: 'Quyền Trượng: {x} là {role}.',
  cauldY: 'Vạc Phù Thủy: {x} là Dân Làng thường.', cauldN: 'Vạc Phù Thủy: {x} không phải Dân Làng thường.', mirror: 'Gương Nhân Bản: {x} là {role}.', mirrorGain: 'Bạn có thêm năng lực của {role}.',
  stone: 'Đá Biến Đổi: vai mới của bạn là {role}.', claw: 'Móng Vuốt: bạn đã gia nhập bầy Sói.', artDone: 'Bạn đã dùng {c} lên {x}.', rod: 'Gậy Tái Sinh: bạn sống lại với vai {role}.',
  amulet: 'Bạn giữ Bùa Hộ Mệnh: không thể chết. Từ sáng mai phải trao cho người khác.', shieldOn: 'Khiên Hộ Vệ che chắn {x} đêm nay.', cloak: 'Áo Choàng: bạn không thể bị loại vào ban ngày.',
  bowed: 'Có người bắn Cung Săn vào bạn: bạn phải chọn một người bị loại.', bowShot: 'Bạn đã chọn {x} bị loại.', orbMiss: 'Quả Cầu: {x} và {y} không cùng là Sói. Bạn bị loại.',
  rubyDone: 'Hồng Ngọc: buộc {x} rồi {y} lật Artifact.', denyHit: 'Kim Cương: đã hủy {c} của {x}.', denied: '{c} của bạn đã bị hủy.', denyMiss: 'Kim Cương: {x} không có Artifact nào đang hiệu lực.',
  forced: 'Bạn bị buộc lật {c}.', amuletGone: 'Bùa Hộ Mệnh tan biến: không còn ai chưa từng giữ.', amuletGave: 'Bạn đã trao Bùa Hộ Mệnh cho {x}.', amuletGot: 'Bạn nhận được Bùa Hộ Mệnh: không thể chết. Sáng mai phải trao cho người khác.',
  eye: 'Con Mắt Thấu Thị: đêm qua Tiên Tri soi {x}.', diaryY: 'Nhật Ký: {x} đã thức dậy đêm qua.', diaryN: 'Nhật Ký: {x} ngủ yên đêm qua.'});
Object.assign(L.en.info, {artOn: '{c} is now in effect.', ringY: 'Ring of Truth: {x} is on the wolf side.', ringN: 'Ring of Truth: {x} is not on the wolf side.', staff: 'Staff: {x} is the {role}.',
  cauldY: 'Cauldron: {x} is a plain Villager.', cauldN: 'Cauldron: {x} is not a plain Villager.', mirror: 'Mirror: {x} is the {role}.', mirrorGain: 'You gain the power of the {role}.',
  stone: 'Stone of Alteration: your new role is {role}.', claw: 'Claw: you joined the pack.', artDone: 'You used the {c} on {x}.', rod: 'Rod of Reincarnation: you are back as the {role}.',
  amulet: 'You hold the Amulet of Protection: you cannot die. From tomorrow morning you must pass it on.', shieldOn: 'The Shield protects {x} tonight.', cloak: 'Cloak: you cannot be eliminated during the day.',
  bowed: 'Someone drew the Bow on you: you must pick a player to eliminate.', bowShot: 'You chose {x} to fall.', orbMiss: 'Orb: {x} and {y} are not both wolves. You are eliminated.',
  rubyDone: 'Ruby: {x}, then {y}, are forced to play their artifact.', denyHit: 'Diamond: cancelled the {c} of {x}.', denied: 'Your {c} was cancelled.', denyMiss: 'Diamond: {x} has no artifact in effect.',
  forced: 'You are forced to play the {c}.', amuletGone: 'The Amulet fades: everyone alive has held it.', amuletGave: 'You passed the Amulet to {x}.', amuletGot: 'You received the Amulet of Protection: you cannot die. Tomorrow morning you must pass it on.',
  eye: 'Eye of the Beholder: last night the Seer read {x}.', diaryY: 'Diary: {x} woke up last night.', diaryN: 'Diary: {x} slept through last night.'});
Object.assign(L.vi.log, {spared: '{x} thoát chết một cách bí ẩn!', spear: '{x} bị Thương Phẫn Nộ đâm. Vai thật: {role}.', orb: 'Quả Cầu Phán Đoán đã vạch mặt hai con Sói!', back: '{x} đã trở lại cuộc chơi!', artPlay: '{x} đã đánh lá {c}.', artPlayForced: '{x} bị Hồng Ngọc buộc đánh lá {c}.'});
Object.assign(L.en.log, {spared: '{x} escaped death mysteriously!', spear: '{x} was struck by the Spear of Fury. True role: {role}.', orb: 'The Orb of Speculation exposed two wolves!', back: '{x} has returned to the game!', artPlay: '{x} played {c}.', artPlayForced: '{x} was forced by the Ruby to play {c}.'});
L.vi.reason.art = 'bị một Artifact loại'; L.en.reason.art = 'eliminated by an artifact';
L.vi.pr.blockedArt = ['Bạn mất năng lực', 'Một Artifact đang vô hiệu hóa năng lực vai trò của bạn.']; L.en.pr.blockedArt = ['Your power is gone', 'An artifact has switched off your role power.'];
const t = k => L[lang][k];
const ART = Object.fromEntries((D.artifacts || []).map(a => [a.id, a]));
const aName = id => ART[id] ? ART[id][lang][0] : '';
const aCol = id => ART[id] && ART[id].g ? '#4cc36b' : '#e8b931';
const aCard = (id, state) => ART[id] ? `<div class="acard" style="--a:${aCol(id)}"><b>${esc(aName(id))} · ${esc(ART[id].g ? t('artGreen') : t('artYellow'))}${state ? ` · ${esc(t('artSt')[state] || '')}` : ''}</b><small>${esc(ART[id][lang][1])}</small></div>` : '';
const ICON = {
 dan: '<path d="M6 26 24 10l18 16Z"/><circle cx="24" cy="33" r="7"/>', eye: '<path d="M4 24c6-9 13-13 20-13s14 4 20 13c-6 9-13 13-20 13S10 33 4 24Z"/><circle cx="24" cy="24" r="6"/>',
 potion: '<path d="M19 6h10M20 6v10L10 36a5 5 0 0 0 4 7h20a5 5 0 0 0 4-7L28 16V6"/><path d="M14 30h20"/>', gun: '<path d="M4 24h30l4-4h6v6h-8l-4 4H20l-3 8h-7l3-8H4Z"/>',
 arrow: '<path d="M8 40 36 12M28 10h10v10M8 34v6h6"/><path d="M18 18c-2-3 1-7 4-5 3-2 6 2 4 5l-4 4Z"/>', shield: '<path d="M24 5 40 11v12c0 10-7 17-16 20C15 40 8 33 8 23V11Z"/><path d="m17 24 5 5 9-10"/>',
 crow: '<path d="M6 30c8-2 12-10 20-10 5 0 8 3 10 6l6 1-6 3c-2 6-9 10-18 10l-6 4 2-6Z"/>', girl: '<circle cx="24" cy="18" r="8"/><path d="M16 16l-6 6M32 16l6 6M12 42c2-8 6-12 12-12s10 4 12 12"/>',
 candle: '<path d="M18 22h12v20H18Z"/><path d="M24 6c4 5 4 9 0 11-4-2-4-6 0-11Z"/>', skull: '<path d="M10 22a14 14 0 0 1 28 0v8l-4 2v8H14v-8l-4-2Z"/><circle cx="18" cy="24" r="3"/><circle cx="30" cy="24" r="3"/>',
 paw: '<circle cx="24" cy="31" r="7"/><circle cx="13" cy="21" r="3.5"/><circle cx="20" cy="13" r="3.5"/><circle cx="28" cy="13" r="3.5"/><circle cx="35" cy="21" r="3.5"/>',
 star: '<path d="m24 6 5.5 11.5L42 19l-9 8.5 2.2 12.5L24 34l-11.2 6 2.2-12.5-9-8.5 12.5-1.5Z"/>', bomb: '<circle cx="21" cy="29" r="12"/><path d="M29 20l5-5M34 15c2-3 5-4 8-3M36 9l2-3M40 14l3-1"/>',
 fist: '<path d="M14 22v-8a3 3 0 0 1 6 0v6M20 20v-8a3 3 0 0 1 6 0v8M26 20v-6a3 3 0 0 1 6 0v8M32 22v-3a3 3 0 0 1 6 0v9c0 8-5 14-13 14h-2c-6 0-11-5-11-11v-8l6 4"/>',
 wolf: '<path d="M10 8l6 12h16l6-12M16 20l-4 10 12 12 12-12-4-10"/><path d="M19 28h2M27 28h2"/>',
 cub: '<path d="M11 16l3-9 7 7h6l7-7 3 9"/><circle cx="24" cy="27" r="13"/><path d="M19 25h.5M28.5 25h.5"/><path d="M21 31.5c2 2 4 2 6 0"/><path d="M24 29.5v2"/>',
 curse: '<path d="M9 14l6 10h18l6-10M15 24l-3 8 12 11 12-11-3-8"/><path d="M18.5 31.5l3 1.5M29.5 31.5l-3 1.5"/><path d="M24 26v4M22 28h4"/><path d="M27 3.5a6 6 0 1 0 3.6 9.6 4.8 4.8 0 0 1-3.6-9.6Z"/><path d="M17 43v3M31 43v3"/>', mist: '<path d="M6 18h28M12 26h30M6 34h26M14 42h20"/>',
 syringe: '<path d="M30 8l10 10M35 13 17 31h-6v-6l18-18M11 37l-5 5M21 21l4 4M25 17l4 4"/>', moon: '<path d="M30 6a18 18 0 1 0 12 26A15 15 0 0 1 30 6Z"/>',
 wing: '<path d="M8 36c4-14 14-24 32-28-2 10-6 16-12 20 4 0 7-1 10-3-4 8-12 12-22 12Z"/>', knife: '<path d="M8 40l10-10M18 30 40 8c0 10-6 20-16 26Z"/><path d="M14 26l8 8"/>',
 fire: '<path d="M24 6c8 8 12 14 12 22a12 12 0 0 1-24 0c0-6 3-9 6-12 0 5 2 7 4 8 0-7 1-12 2-18Z"/>', star4: '<path d="M24 4 28 20 44 24 28 28 24 44 20 28 4 24 20 20Z"/>',
 crown: '<path d="M8 36 6 14l10 8 8-12 8 12 10-8-2 22Z"/><path d="M8 40h32"/>', grave: '<path d="M14 42V18a10 10 0 0 1 20 0v24Z"/><path d="M24 22v10M19 26h10M8 42h32"/>'
};
const rName = id => ROLE[id] ? ROLE[id][lang][0] : '?';
const rCol = id => (ROLE[id] && ROLE[id].c) || D.teams[ROLE[id] ? ROLE[id].t : 'v'].c;
const svg = id => `<svg viewBox="0 0 48 48" aria-hidden="true">${ICON[ROLE[id].ic]}</svg>`;
const card = id => { const r = ROLE[id]; return `<div class="rcard" style="--t:${rCol(id)}"><div class="emb">${svg(id)}</div><h2>${esc(r[lang][0])}</h2><div class="team">${esc(D.teams[r.t][lang])}</div><p>${esc(r[lang][1])}</p><span class="peek">${t('peek')}</span></div>`; };

/* ---------- 3D scene ---------- */
let scene = null;
try { scene = window.THREE && THREE.OrbitControls ? MSScene($('#stage'), $('#c'), D, {low, noMerge: /[?&]nomerge=1(&|$)/.test(location.search)}) : null; } catch (e) { console.error(e); }
if (scene) { scene.relabel('LÀNG GỐC ĐA'); scene.autoRotate = true; scene.setPlayers([]); scene.view({night: true, dead: new Set()}); }

/* ---------- network ---------- */
const infoOpen = new Set(); // lobby: which role explanations are unfolded
let artSel = {}, pauseT = null, ws = null, S = null, me = null, offset = 0, retry = 0, sel = [], witchSave = false, infectOn = false, promptKey = '', seatIds = '', prevPhase = null, chats = [], denChats = [], denWasOpen = false, unread = false, leaving = false;
const CFG = window.MS_CONFIG || {};
const voice = MSVoice(o => send(o), {api: CFG.api || ''});
const sfx = MSSfx(); sfx.on = store.get('ms_sound', '1') === '1'; sfx.musicOn = store.get('ms_music', '1') === '1';
// background music by moment: entering the village (home, lobby, role reveal), daytime, the hanging vote; nights keep only crickets
// lobby → reveal sting → night (the lovers hear their own theme on their turn) → day / vote → an ending per outcome
const trackFor = st => !st || st.phase === 'lobby' ? 'lobby' : st.phase === 'reveal' ? 'reveal'
  : st.phase === 'night' ? (st.sub === 'lovers' && st.you && st.you.lovers ? 'love' : 'night')
  : st.phase === 'end' ? (st.winner === 'village' ? 'win_village' : st.winner === 'wolves' ? 'win_wolves' : 'win_other')
  : st.phase === 'day' ? (st.sub === 'vote' || st.sub === 'lastwords' || st.sub === 'confirm' || st.sub === 'verdict' ? 'vote' : 'day') : null;
function send(o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
function connect(first) {
  if (ws && ws.readyState <= 1) { if (first) send(first); return; }
  ws = new WebSocket(CFG.server || (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  ws.onopen = () => { retry = 0; if (first) send(first); else { const code = sess.get('ms_code'), token = sess.get('ms_token'); if (code && token) send({t: 'resume', code, token}); } first = null; };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; }
    if (m.t === 'state') onState(m); else if (m.t === 'chat') onChat(m); else if (m.t === 'rtc') voice.signal(m.from, m.data); else if (m.t === 'error') onError(m.code); };
  ws.onclose = e => {
    if (leaving) return;
    if (e.code === 4001) { toast(t('kicked')); return reset(); }
    if (e.code === 4000) return;
    if (S) { toast(t('conn')); setTimeout(() => connect(), Math.min(5000, 600 * ++retry)); }
  };
}
function reset() { sfx.night(false); sfx.music('lobby'); leaving = true; sess.del('ms_code'); sess.del('ms_token'); voice.leave(); if (ws) ws.close(); ws = null; S = null; me = null; chats = []; denChats = []; setTimeout(() => { leaving = false; }, 50); render(); }
function onError(code) {
  const msg = t('err')[code] || code;
  if (!S) { $('#homeErr').textContent = msg; if (code === 'noroom' || code === 'expired') { sess.del('ms_code'); sess.del('ms_token'); } }
  else if (S.phase === 'lobby') $('#lobbyErr').textContent = msg; else toast(msg);
}
function onState(m) {
  sounds(S, m); sfx.music(trackFor(m));
  S = m; me = m.you; offset = m.now - Date.now();
  sess.set('ms_code', m.code); sess.set('ms_token', me.token);
  if (history.replaceState) history.replaceState(null, '', '?r=' + m.code);
  render();
}
function onChat(m) {
  if (m.ch === 'wolf' || m.ch === 'love' || m.ch === 'seance') { denChats.push(m); if (denChats.length > 120) denChats.shift(); return renderDen(); }
  chats.push(m); if (chats.length > 120) chats.shift(); if ($('#chatBox').hidden) unread = true; renderChat(); renderTabs(); }

/* ---------- rendering ---------- */
const byId = id => S && S.players.find(p => p.id === id);
const nm = id => { const p = byId(id); return p ? esc(p.name) : '?'; };
function render() {
  document.documentElement.lang = lang;
  staticText();
  const inRoom = !!S, inGame = inRoom && S.phase !== 'lobby';
  $('#home').hidden = inRoom; $('#lobby').hidden = !inRoom || inGame;
  for (const id of ['#side', '#feed', '#phase', '#myCard']) $(id).hidden = !inGame;
  $('#micBtn').hidden = !inRoom; $('#leaveBtn').hidden = !inRoom;
  $('#skipBtn').hidden = !(inGame && me.host && S.phase !== 'end');
  $('#dock').hidden = !inGame; if (!inGame) setSheet('');
  $('#dockFeed').classList.toggle('unread', unread);
  const asleep = !!(inGame && me.sleeping);
  document.body.classList.toggle('asleep', asleep);
  // the veil is opaque once its 1.4 s fade ends: stop drawing the 3D scene nobody can see (saves battery on phones)
  clearTimeout(pauseT); if (scene) { if (asleep) pauseT = setTimeout(() => { scene.paused = true; }, 1600); else scene.paused = false; }
  document.body.classList.toggle('ghost', !!(inGame && !me.alive && S.phase !== 'end'));
  if (!inRoom) { $('#prompt').hidden = true; $('#reveal').hidden = true; $('#endScr').hidden = true; if (scene) { scene.setPlayers([]); seatIds = ''; scene.view({night: true, dead: new Set()}); } return; }
  const key = S.phase + S.n + S.sub; if (key !== promptKey) { promptKey = key; sel = []; artSel = {}; witchSave = false; infectOn = false; }
  if (S.phase === 'lobby') {
    // back from a finished game: close every in-game overlay, otherwise the end screen keeps covering the lobby
    $('#endScr').hidden = true; $('#reveal').hidden = true; $('#prompt').hidden = true; $('#prompt').innerHTML = '';
    renderLobby(); denChats = [];
  } else renderGame();
  // the den opens only for the living pack during the wolves' turn; the side list steps aside for it
  const den = inGame && me.den ? me.den : null; $('#den').hidden = !den; if (den) $('#side').hidden = true;
  $('#den').classList.toggle('love', den === 'love'); $('#den').classList.toggle('seance', den === 'seance');
  if (den && den !== denWasOpen) { renderDen(); if (matchMedia('(pointer:fine)').matches) setTimeout(() => $('#denIn').focus(), 300); }
  denWasOpen = den;
  // nobody chats in the public channel at night (wolves use the den)
  const lock = inGame && S.phase === 'night'; $('#chatIn').disabled = lock; $('#sendBtn').disabled = lock;
  $('#chatIn').placeholder = lock ? t('nightLock') : t('chatPh');
  renderScene();
  voice.update(me.id, S.players.filter(p => !p.bot && p.online && p.id !== me.id).map(p => p.id), me.hear, me.audience);
  prevPhase = S.phase;
}
function staticText() {
  const set = (sel, k) => { $(sel).textContent = t(k); };
  set('#hT', 'hT'); set('#nameL', 'nameL'); set('#createBtn', 'create'); set('#orT', 'orT'); set('#joinBtn', 'join'); set('#codeL', 'codeL'); set('#copyBtn', 'copy');
  set('#plT', 'plT'); set('#compT', 'compT'); set('#autoBtn', 'auto'); set('#botBtn', 'bot'); set('#startBtn', 'start'); set('#sideT', 'sideT'); set('#sendBtn', 'send');
  set('#leaveBtn', 'leave'); set('#dockSide', 'sideT'); set('#dockFeed', 'tabLog'); set('#skipBtn', 'skipBtn'); set('#againBtn', 'again'); set('#revealHint', 'revealHint'); set('#endWait', 'endWait');
  $('#nameIn').placeholder = t('namePh'); $('#chatIn').placeholder = t('chatPh');
  $('#langBtn').textContent = lang === 'vi' ? 'EN' : 'VI'; $('#gfxBtn').textContent = low ? t('gfxLo') : t('gfxHi');
  $('#musBtn').textContent = sfx.musicOn ? t('musOn') : t('musOff'); $('#musBtn').setAttribute('aria-pressed', String(sfx.musicOn));
  $('#sndBtn').textContent = sfx.on ? t('sndOn') : t('sndOff'); $('#sndBtn').setAttribute('aria-pressed', String(sfx.on));
  const locked = !!(S && S.sub === 'lastwords' && S.accused && me && S.accused !== me.id && me.alive);   // ghosts keep their mic (only other ghosts hear them)
  $('#micTxt').textContent = locked ? t('micLocked') : voice.micOn ? t('micOn') : t('micOff'); $('#micBtn').setAttribute('aria-pressed', String(voice.micOn && !locked));
  $('#micBtn').classList.toggle('locked', locked); $('#micBtn').title = locked ? t('micLocked') : 'Mic';
  renderTabs();
}
function renderTabs() { if ($('#dockFeed')) $('#dockFeed').classList.toggle('unread', unread); $('#tabLog').textContent = t('tabLog'); $('#tabChat').textContent = t('tabChat') + (unread ? ' •' : ''); }

function renderLobby() {
  const host = me.host, n = S.players.length;
  $('#codeV').textContent = S.code;
  $('#lobbyPlayers').innerHTML = S.players.map(p => `<li class="${p.id === me.id ? 'me' : ''}"><span class="nm">${esc(p.name)}</span>${p.host ? `<span class="tag">${t('host')}</span>` : ''}${p.bot ? `<span class="tag">${t('botTag')}</span>` : ''}${p.id === me.id ? `<span class="tag">${t('you')}</span>` : ''}${p.online ? '' : `<span class="off">${t('offline')}</span>`}${host && p.id !== me.id ? `<button class="x" data-kick="${esc(p.id)}" aria-label="${t('kick')} ${esc(p.name)}">×</button>` : ''}</li>`).join('');
  $('#botBtn').hidden = !host || n >= 12; $('#autoBtn').hidden = !host;
  const roles = S.setup.roles, total = Object.values(roles).reduce((a, b) => a + b, 0);
  // every role row can unfold its explanation (ⓘ), or all at once with the toggle next to the title
  $('#infoAll').textContent = infoOpen.size >= S.playable.length ? t('infoNone') : t('infoAll');
  $('#comp').innerHTML = S.playable.map(id => { const c = roles[id] || 0, multi = id === 'dan' || id === 'soi', open = infoOpen.has(id);
    return `<div class="crow${c ? ' on' : ''}${open ? ' open' : ''}" style="--t:${rCol(id)}"><span class="mini">${svg(id)}</span><div><b>${esc(rName(id))}<button class="info" data-info="${id}" aria-expanded="${open}" aria-label="${esc(fmt(t('infoBtn'), {x: rName(id)}))}">i</button></b><small>${esc(D.teams[ROLE[id].t][lang])}</small></div>
      <div class="step"><button data-r="${id}" data-d="-1" ${!host || !c ? 'disabled' : ''} aria-label="−">−</button><span>${c}</span><button data-r="${id}" data-d="1" ${!host || (!multi && c >= 1) || total >= 12 ? 'disabled' : ''} aria-label="+">+</button></div>${open ? `<p class="cdesc">${esc(ROLE[id][lang][1])}</p>` : ''}</div>`; }).join('')
    + (D.roles.some(r => !r.ready) ? `<p class="later">${esc(fmt(t('later'), {x: D.roles.filter(r => !r.ready).map(r => r[lang][0]).join(', ')}))}</p>` : '');
  const cc = $('#compCount'); cc.textContent = `${total} / ${n}`; cc.className = 'count ' + (total === n ? 'good' : 'bad');
  const tm = (k, v) => `<label>${t(k)}<input type="number" min="${k === 'lastSec' ? 5 : 10}" max="600" value="${v}" data-tm="${k}" ${host ? '' : 'disabled'}></label>`;
  $('#timers').innerHTML = tm('stepSec', S.setup.stepSec) + tm('debateSec', S.setup.debateSec) + tm('voteSec', S.setup.voteSec) + tm('lastSec', S.setup.lastSec);
  // game mode: Standard or Artifact (host picks; everyone sees the cards in play)
  const mode = S.setup.mode || 'standard';
  $('#modeBox').innerHTML = `<h3>${esc(t('modeT'))}</h3><div class="seg">${['standard', 'artifact'].map(m => `<button class="btn" data-mode="${m}" aria-pressed="${mode === m}" ${host ? '' : 'disabled'}>${esc(D.modes[m][lang][0])}</button>`).join('')}</div><p>${esc(D.modes[mode][lang][1])}</p>`
    + (mode === 'artifact' ? `<h3>${esc(t('artListT'))}</h3><ul class="artlist">${D.artifacts.map(a => `<li style="--a:${aCol(a.id)}"><b>${esc(a[lang][0])}</b> · ${esc(a.g ? t('artGreen') : t('artYellow'))}<br>${esc(a[lang][1])}</li>`).join('')}</ul>` : '');
  $('#startBtn').hidden = !host; $('#startBtn').disabled = !(n >= 4 && total === n && ((roles.soi || 0) + (roles.trang || 0)) > 0);
  $('#waitHost').textContent = host ? '' : t('waitHost');
}
function sendSetup(roles, mode, auto) {
  const tm = k => +($(`[data-tm="${k}"]`) || {}).value || S.setup[k];
  send({t: 'setup', mode: mode || S.setup.mode, roles: roles || S.setup.roles, stepSec: tm('stepSec'), debateSec: tm('debateSec'), voteSec: tm('voteSec'), lastSec: tm('lastSec'), auto: !!auto});
}

function renderGame() {
  const ph = S.phase, night = ph === 'night';
  $('#phPill').textContent = ph === 'reveal' ? t('reveal') : ph === 'end' ? t('end') : `${night ? t('night') : t('day')} ${S.n}`;
  $('#phPill').className = 'pill' + (ph === 'day' ? ' day' : '');
  $('#phName').textContent = S.sub ? t('step')[S.sub] || '' : '';
  $('#veilT').textContent = t('asleep'); $('#veilS').textContent = night && S.sub ? fmt(t('awake'), {x: t('step')[S.sub]}) : '';
  // the sleepers' veil shows the emblem of whoever is awake (the turn itself is public); the moon between turns
  const vsub = S.sub === 'seance' ? 'dong' : S.sub, vr = night && vsub ? (vsub === 'lovers' ? 'lovers' : ROLE[vsub] ? vsub : null) : null, ve = $('#veilRole');
  $('#veilMoon').hidden = !!vr; ve.hidden = !vr;
  if (vr && ve.dataset.k !== vr) {
    ve.dataset.k = vr; ve.style.setProperty('--t', vr === 'lovers' ? '#ff5c8a' : rCol(vr));
    ve.innerHTML = vr === 'lovers' ? HEART_SVG : svg(vr); ve.setAttribute('aria-label', t('step')[S.sub] || '');
    ve.classList.remove('pop'); void ve.offsetWidth; ve.classList.add('pop');
  }
  if (!vr) ve.dataset.k = '';
  // players
  const lovers = new Set(me.lovers || []), tally = S.tally || {count: {}};
  $('#gPlayers').innerHTML = S.players.map(p => { const role = p.role ? `<span class="tag role" style="--t:${rCol(p.role)}">${esc(rName(p.role))}</span>` : '';
    return `<li class="${p.id === me.id ? 'me' : ''}${p.alive ? '' : ' dead'}" data-id="${esc(p.id)}"><span class="sp"></span><span class="nm">${esc(p.name)}</span>
      <span class="right">${S.mayor === p.id ? `<span class="tag">${t('mayorTag')}</span>` : ''}${lovers.has(p.id) && p.id !== me.id ? `<span class="tag">${t('loverTag')}</span>` : ''}${S.sub === 'debate' && p.ready ? `<span class="tag">${t('readyTag')}</span>` : ''}${tally.count[p.id] ? `<span class="tag">${tally.count[p.id]}</span>` : ''}${voteTag(p.id)}${role}${p.online ? '' : `<span class="off">${t('offline')}</span>`}</span></li>`; }).join('')
    + (me.info.length || me.pack || me.art ? `<li class="sys" style="display:block;background:transparent"><b>${t('secret')}</b><br>${artLine()}${me.pack ? esc(fmt(t('pack'), {x: me.pack.map(id => byId(id) ? byId(id).name : '?').join(', ')})) + '<br>' : ''}${me.info.filter(i => t('info')[i.k]).map(i => esc(fmt(t('info')[i.k], {x: pn(i.id), y: pn(i.y), role: rName(i.role), c: aName(i.c)}))).join('<br>')}</li>` : '');
  // log
  $('#logList').innerHTML = S.log.map(e => logLine(e)).join(''); $('#logList').scrollTop = 1e6;
  // my card
  if (me.role) $('#myCard').innerHTML = card(me.role);
  // reveal overlay
  if (ph === 'reveal' && prevPhase !== 'reveal') { $('#bigCard').innerHTML = card(me.role); $('#revealArt').innerHTML = me.art ? aCard(me.art.card) : ''; $('#reveal').hidden = false; $('#flip').classList.remove('open'); setTimeout(() => $('#flip').classList.add('open'), 500); }
  if (ph !== 'reveal' && prevPhase === 'reveal') $('#reveal').hidden = true;
  // end
  $('#endScr').hidden = ph !== 'end';
  if (ph === 'end') { $('#endT').textContent = t('win')[S.winner] || '';
    // the couple is revealed at the end; when the lovers win, their two names stand out in red
    const couple = S.couple || [], loveWin = S.winner === 'lovers' && couple.length === 2, ew = $('#endWin');
    ew.hidden = !loveWin; if (loveWin) ew.innerHTML = `<span class="hrt" aria-hidden="true">♥</span>${fmt(esc(t('coupleWon')), {a: `<b class="red">${nm(couple[0])}</b>`, b: `<b class="red">${nm(couple[1])}</b>`})}<span class="hrt" aria-hidden="true">♥</span>`;
    $('#endList').innerHTML = S.players.map(p => { const lv = couple.includes(p.id); return `<li class="${p.alive ? '' : 'dead'}"><span class="nm${lv && loveWin ? ' red' : ''}">${esc(p.name)}</span><span class="right">${lv ? `<span class="tag">♥ ${esc(t('loverTag2'))}</span>` : ''}${p.card ? `<span class="tag art" style="--a:${aCol(p.card)}">${esc(aName(p.card))}${p.cardUsed ? ' ✓' : ''}</span>` : ''}<span class="tag role" style="--t:${rCol(p.role)}">${esc(rName(p.role))}</span></span></li>`; }).join('');
    $('#againBtn').hidden = !me.host; $('#endWait').hidden = me.host; }
  renderPrompt();
}
function logLine(e) {
  const g = t('log'), k = e[0];
  if (k === 'night') return `<li class="sys">${esc(fmt(g.night, {n: e[1]}))}</li>`;
  if (k === 'day') return `<li class="sys">${esc(fmt(g.day, {n: e[1]}))}</li>`;
  // roles of the dead stay hidden until the game ends (the server only sends e[3] then)
  if (k === 'death') return `<li class="big">${fmt(esc(e[3] ? g.death : g.deathHidden), {x: `<b>${nm(e[1])}</b>`, r: esc(t('reason')[e[2]] || ''), role: e[3] ? esc(rName(e[3])) : ''})}</li>`;
  if (k === 'mayor' || k === 'hang' || k === 'accused' || k === 'spare') return `<li>${fmt(esc(g[k]), {x: `<b>${nm(e[1])}</b>`, v: e[2] == null ? '' : e[2], t: e[3] == null ? '' : e[3], c: e[4] == null ? '' : e[4]})}</li>`;
  if (k === 'shot') return `<li>${fmt(esc(g.shot), {a: `<b>${nm(e[1])}</b>`, b: `<b>${nm(e[2])}</b>`})}</li>`;
  if (k === 'win') return `<li class="big">${esc(t('win')[e[1]])}</li>`;
  if (k === 'artPlay') return `<li class="art">${fmt(esc(e[3] ? g.artPlayForced : g.artPlay), {x: `<b>${nm(e[1])}</b>`, c: `<b class="card">${esc(aName(e[2]))}</b>`})}</li>`;
  if (k === 'spear') return `<li class="big">${fmt(esc(g.spear), {x: `<b>${nm(e[1])}</b>`, role: esc(rName(e[2]))})}</li>`;
  if (k === 'revive' || k === 'boom' || k === 'spared' || k === 'back') return `<li class="big">${fmt(esc(g[k]), {x: `<b>${nm(e[1])}</b>`})}</li>`;
  if (k === 'coup') return `<li class="big">${fmt(esc(e[3] ? g.coupOk : g.coupFail), {a: `<b>${nm(e[1])}</b>`, b: `<b>${nm(e[2])}</b>`})}</li>`;
  return `<li>${esc(g[k] || k)}</li>`;
}
function renderDen() {
  const mode = me && me.den, love = mode === 'love', seance = mode === 'seance', k = love ? 'love' : seance ? 'seance' : 'den';
  $('#denIc').innerHTML = love ? HEART_SVG : seance ? svg('dong') : WOLF_SVG;
  $('#denT').textContent = t(k + 'T'); $('#denS').textContent = t(k + 'S'); $('#denIn').placeholder = t(k + 'Ph'); $('#denSend').textContent = t('send');
  if (seance && me.prompt) $('#denPack').textContent = fmt(t('seanceWith'), {x: (byId(me.prompt.with) || {}).name || '?'});
  else if (love && me.lovers) $('#denPack').textContent = fmt(t('loveWith'), {x: (byId(me.lovers.find(id => id !== me.id)) || {}).name || '?'});
  else if (me && me.pack) $('#denPack').textContent = fmt(t('denPack'), {x: me.pack.filter(id => (byId(id) || {}).alive).map(id => byId(id).name).join(', ')});
  const n = S ? S.n : 0, ch = love ? 'love' : seance ? 'seance' : 'wolf', list = denChats.filter(c => c.n === n && c.ch === ch);
  $('#denList').innerHTML = list.length ? list.map(c => `<li class="${me && c.from === me.id ? 'mine' : ''}"><b>${esc(c.name)}</b>: ${esc(c.text)}</li>`).join('') : `<li class="empty">${esc(t(k + 'Empty'))}</li>`;
  $('#denList').scrollTop = 1e6;
}
function renderChat() {
  $('#chatList').innerHTML = chats.map(c => `<li class="${c.ch === 'all' ? '' : c.ch}">${c.ch !== 'all' ? `[${esc(t('ch')[c.ch])}] ` : ''}<b>${esc(c.name)}</b>: ${esc(c.text)}</li>`).join('');
  $('#chatList').scrollTop = 1e6;
}
function renderPrompt() {
  const box = $('#prompt'), p = me.prompt, pr = t('pr');
  if (S.phase === 'day' && S.sub === 'debate' && !me.alive && me.art && me.art.tasks.length) { box.hidden = false; box.innerHTML = artPanel(); return; }   // the dead: only the Rod of Reincarnation
  if (S.phase === 'day' && S.sub === 'debate' && me.alive) {
    const mine = byId(me.id) || {}, coup = p && p.kind === 'coup';
    box.hidden = false; box.innerHTML = `<h3>${pr.debate[0]}</h3><p>${pr.debate[1]}</p><div class="prow"><button class="btn" data-ready aria-pressed="${!!mine.ready}">${t('ready')}</button></div>`
      // the Dictator's one-time coup sits under the debate
      + (coup ? `<hr class="sep"><h3>${esc(pr.coup[0])}</h3><p>${esc(pr.coup[1])}</p><div class="tgts">${p.options.map(id => `<button class="tgt" data-t="${esc(id)}" aria-pressed="${sel.includes(id)}">${nm(id)}</button>`).join('')}</div><div class="prow"><button class="btn main" data-coup ${sel.length === 1 ? '' : 'disabled'}>${esc(t('coupBtn'))}</button></div>` : '')
      + artPanel();
    return;
  }
  if (S.sub === 'lastwords') {   // last words: the condemned has the floor, everyone else listens (and may chat)
    box.hidden = false;
    if (p && p.kind === 'lastwords') box.innerHTML = `<h3>${esc(t('lwMeH'))}</h3><p>${esc(t('lwMe'))}</p><div class="prow">${voice.micOn ? '' : `<button class="btn main" data-mic>${esc(t('lwMic'))}</button>`}<button class="btn" data-ok>${esc(t('lwDone'))}</button></div>`;
    else box.innerHTML = `<h3>${esc(t('step').lastwords)}</h3><p>${fmt(esc(t(me.alive ? 'lwOther' : 'lwGhost')), {x: `<b>${nm(S.accused)}</b>`})}</p>`;
    return;
  }
  if (S.sub === 'confirm' && (!p || p.kind !== 'confirm')) {   // the accused (and the dead) watch the second vote
    const tl = S.tally || {};
    box.hidden = false; box.innerHTML = `<h3>${esc(t('step').confirm)}</h3><p>${S.accused === me.id ? esc(t('cfMe')) : fmt(esc(t('cfWatch')), {x: `<b>${nm(S.accused)}</b>`})}</p><p class="muted">${esc(fmt(t('cfCount'), {y: tl.yes || 0, n: tl.no || 0, need: tl.need, total: tl.total}))}</p>` + voteList(); return;
  }
  if (!p || (S.phase !== 'night' && S.phase !== 'day')) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  const [title, desc] = (p.double ? pr.soi2 : pr[p.step]) || ['', ''];
  const chip = (id, on, extra = '') => `<button class="tgt${extra}" data-t="${esc(id)}" aria-pressed="${on}">${nm(id)}${S.tally && S.tally.count[id] ? `<span class="vc">${S.tally.count[id]}</span>` : ''}</button>`;
  if (p.kind === 'vote') {
    const my = S.tally && S.tally.votes[me.id], tl = S.tally || {};
    box.innerHTML = `<h3>${title}</h3><p>${esc(fmt(desc, {need: tl.need || '?', total: tl.total || '?', cast: tl.cast || 0}))}</p><div class="tgts">${p.options.map(id => chip(id, my === id)).join('')}<button class="tgt" data-blank aria-pressed="${my === 'blank'}">${esc(t('blank'))}</button><button class="tgt" data-unvote ${my ? '' : 'disabled'}>${esc(t('unvote'))}</button></div>` + voteList(); return;
  }
  if (p.kind === 'confirm') {
    const my = S.tally && S.tally.votes[me.id], tl = S.tally || {}, x = `<b>${nm(S.accused)}</b>`;
    box.innerHTML = `<h3>${fmt(esc(t('cfT')), {x})}</h3><p>${fmt(esc(t('cfTxt')), {x, need: tl.need, total: tl.total})}</p>`
      + `<div class="prow"><button class="btn main" data-cf="yes" aria-pressed="${my === 'yes'}">${esc(t('cfYes'))}</button><button class="btn" data-cf="no" aria-pressed="${my === 'no'}">${esc(t('cfNo'))}</button><button class="btn" data-unvote ${my ? '' : 'disabled'}>${esc(t('unvote'))}</button></div>`
      + `<p class="muted">${esc(fmt(t('cfCount'), {y: tl.yes || 0, n: tl.no || 0, need: tl.need, total: tl.total}))}</p>` + voteList(); return;
  }
  if (p.kind === 'lovers') {
    box.innerHTML = `<div class="lovebox"><div class="hearts" aria-hidden="true">♥</div><h3>${esc(t('loveH'))}</h3><p>${fmt(esc(t('loveTxt')), {x: `<b>${nm(p.partner)}</b>`})}</p>`
      + (p.mixed ? `<p class="third">${esc(t('loveThird'))}</p>` : '')
      + `<div class="prow">${p.done ? `<span class="muted">${esc(t('loveWait'))}</span>` : `<button class="btn lovebtn" data-ok>${esc(t('loveOk'))}</button>`}</div></div>`; return;
  }
  if (p.kind === 'blocked') { const b = p.why === 'art' ? pr.blockedArt : pr.blocked; box.innerHTML = `<h3>${esc(b[0])}</h3><p>${esc(b[1])}</p>`; return; }
  if (p.done && p.kind !== 'seance') { box.innerHTML = `<h3>${p.kind === 'peek' ? esc(pr.peek[0]) : title}</h3><p>${t('done')}</p>` + (p.votes ? packVotes(p) : ''); return; }
  if (p.kind === 'seance') {
    box.innerHTML = `<h3>${esc(t('step').seance)}</h3><p>${fmt(esc(t(p.ghost ? 'seanceGhost' : 'seanceMe')), {x: `<b>${nm(p.with)}</b>`})}</p>` + (p.ghost || p.done ? '' : `<div class="prow"><button class="btn" data-ok>${esc(t('seanceEnd'))}</button></div>`); return;
  }
  if (p.kind === 'curse') {   // one victim, or two on the Wolf Cub's revenge night: the Cursed Wolf may curse one of them
    const vs = p.victims || (p.victim ? [p.victim] : []), two = vs.length > 1, list = (ids) => ids.map(id => `<b>${nm(id)}</b>`).join(lang === 'vi' ? ' và ' : ' and ');
    box.innerHTML = `<div class="cursebox"><h3>${esc(pr.soiden[0])}</h3><p>${!vs.length ? esc(t('curseNone')) : two ? fmt(esc(t('curseTxt2')), {x: list(vs)}) : fmt(esc(t('curseTxt')), {x: `<b>${nm(vs[0])}</b>`})}</p><div class="prow">`
      + (vs.length ? vs.map(id => `<button class="btn cursebtn" data-curse="${esc(id)}">${two ? fmt(esc(t('curseOne')), {x: nm(id)}) : esc(t('curseBtn'))}</button>`).join('') + `<button class="btn" data-curse="0">${esc(t('curseNo'))}</button>` : `<button class="btn" data-curse="0">${esc(t('curseOk'))}</button>`) + '</div></div>'; return;
  }
  if (p.kind === 'peek') { box.innerHTML = `<h3>${esc(pr.peek[0])}</h3><p>${esc(pr.peek[1])}</p><div class="prow"><button class="btn main" data-peek="1">${esc(t('peekBtn'))}</button><button class="btn" data-peek="0">${esc(t('sleepBtn'))}</button></div>`; return; }
  if (p.kind === 'lua') {
    box.innerHTML = `<h3>${esc(pr.lua[0])}</h3><p>${esc(t('douse'))}</p><div class="tgts">${p.options.map(id => chip(id, sel.includes(id))).join('')}</div>`
      + (p.doused.length ? `<p class="muted">${esc(fmt(t('marked'), {x: p.doused.map(id => (byId(id) || {}).name).join(', ')}))}</p>` : '')
      + `<div class="prow"><button class="btn main" data-confirm ${sel.length === 1 ? '' : 'disabled'}>${t('confirm')}</button>${p.canIgnite ? `<button class="btn" data-ignite>${esc(fmt(t('ignite'), {n: p.doused.length}))}</button>` : ''}<button class="btn" data-skip>${t('skip')}</button></div>`; return;
  }
  if (p.kind === 'witch') {
    const vs = p.victims || (p.victim ? [p.victim] : []), list = (ids) => ids.map(id => `<b>${nm(id)}</b>`).join(lang === 'vi' ? ' và ' : ' and ');
    box.innerHTML = `<h3>${title}</h3><p>${vs.length ? fmt(esc(t('bitten')), {x: list(vs)}) : t('noBite')}</p>
      ${p.canSave ? `<div class="prow" style="margin-bottom:10px">${vs.map(id => `<button class="btn" data-save="${esc(id)}" aria-pressed="${witchSave === id}">${fmt(esc(t('save')), {x: nm(id)})}</button>`).join('')}</div>` : ''}
      ${p.canPoison ? `<p>${t('poison')}</p><div class="tgts">${p.options.map(id => chip(id, sel.includes(id))).join('')}</div>` : ''}
      ${!p.canSave && !p.canPoison ? `<p>${t('noPotion')}</p>` : ''}
      <div class="prow"><button class="btn main" data-confirm>${t('confirm')}</button></div>`; return;
  }
  box.innerHTML = `<h3>${title}</h3><p>${desc}</p><div class="tgts">${p.options.map(id => chip(id, sel.includes(id))).join('')}</div>`
    + (p.votes ? packVotes(p) : '')
    + (p.marked && p.marked.length ? `<p class="muted">${esc(fmt(t('marked'), {x: p.marked.map(id => (byId(id) || {}).name).join(', ')}))}</p>` : '')
    + (p.canInfect ? `<div class="prow" style="margin-bottom:10px"><button class="btn" data-infect aria-pressed="${infectOn}">${esc(t('infect'))}</button></div>` : '')
    + `<div class="prow"><button class="btn main" data-confirm ${sel.length >= p.min && sel.length <= p.max ? '' : 'disabled'}>${t('confirm')}</button>${p.skip ? `<button class="btn" data-skip>${t('skip')}</button>` : ''}</div>`;
}
// Artifact mode: my card during the debate, plus anything I owe (Bow victim's pick, forced Ruby play, amulet hand-over, Shield)
function artLine() {
  const a = me.art; if (!a) return '';
  return `<span class="tag art" style="--a:${aCol(a.card)}">${esc(aName(a.card))} · ${esc(t('artSt')[a.state] || '')}</span>${a.amulet ? ' ' + esc(t('artAmulet')) : ''}${me.extra ? ' ' + esc(fmt(t('artExtra'), {x: rName(me.extra)})) : ''}${me.claw ? ' ' + esc(t('artClaw')) : ''}<br>`;
}
function artPanel() {
  const a = me.art; if (!a) return '';
  const C = ART[a.card], tasks = a.tasks || [];
  let h = `<hr class="sep"><div class="artbox" style="--a:${aCol(a.card)}"><h3>${esc(t('artMine'))}: ${esc(aName(a.card))} <span class="chip">${esc(C.g ? t('artGreen') : t('artYellow'))}</span> <span class="st">${esc(t('artSt')[a.state] || '')}</span></h3>`;
  if (a.state === 'ready') h += `<p>${esc(C[lang][1])}</p>`;
  if (a.amulet) h += `<p class="muted">${esc(t('artAmulet'))}</p>`;
  if (a.shield && a.shield.tonight) h += `<p class="muted">${fmt(esc(t('artShieldNow')), {x: `<b>${nm(a.shield.tonight)}</b>`})}</p>`;
  for (const k of tasks) {
    const head = k.op === 'bow' ? [t('artBowH'), t('artBow'), t('artBowBtn')] : k.op === 'pass' ? [t('artPassH'), t('artPass'), t('artPassBtn')] : k.op === 'shield' ? [t('artShieldH'), t('artShield'), t('artShieldBtn')]
      : k.forced ? [t('artForcedH'), t('artForced'), t('artPlay')] : ['', me.alive ? t('artHint') : t('artRod'), t('artPlay')];
    const s = artSel[k.op] || [];
    h += (head[0] ? `<h4 class="${k.op === 'bow' || k.forced ? 'forced' : ''}">${esc(head[0])}</h4>` : '') + `<p class="muted">${esc(head[1])}${k.n > 1 ? ' ' + esc(fmt(t('artPick'), {n: k.n})) : ''}</p>`
      + (k.n ? `<div class="tgts">${k.options.map(id => `<button class="tgt" data-a="${k.op}" data-aid="${esc(id)}" aria-pressed="${s.includes(id)}">${nm(id)}${s.includes(id) && k.n > 1 ? `<span class="vc">${s.indexOf(id) + 1}</span>` : ''}</button>`).join('')}</div>` : '')
      + `<div class="prow"><button class="btn main" data-art="${k.op}" ${s.length === k.n ? '' : 'disabled'}>${esc(head[2])}</button></div>`;
  }
  return h + '</div>';
}
const pn = id => byId(id) ? byId(id).name : '?';
// what a player voted, for everyone to see: "→ name", blank, or hang / spare in the second round
function voteOf(id) { const v = S && S.tally && S.tally.votes ? S.tally.votes[id] : null; if (!v) return ''; return v === 'blank' ? t('blank') : v === 'yes' ? t('cfYes') : v === 'no' ? t('cfNo') : '→ ' + pn(v); }
function voteTag(id) { const v = voteOf(id); return v ? `<span class="tag vote">${esc(v)}</span>` : ''; }
function voteList() {
  const v = S.tally && S.tally.votes ? Object.keys(S.tally.votes) : [];
  return v.length ? `<p class="muted votes">${esc(t('votesT'))}: ${v.map(id => `<b>${nm(id)}</b> ${esc(voteOf(id))}`).join(' · ')}</p>` : '';
}
function packVotes(p) { const v = Object.entries(p.votes || {}); if (!v.length) return ''; return `<p class="muted">${t('packVotes')}: ${v.map(([w, tg]) => `${nm(w)} → ${[].concat(tg).map(nm).join(' + ')}`).join(', ')}</p>`; }
function toggleTarget(id) {
  const p = me && me.prompt; if (!p || !p.options.includes(id)) return;
  if (p.kind === 'vote') { send({t: 'act', targets: [id]}); return; }
  if (p.done) return;
  const max = p.kind === 'witch' || p.kind === 'lua' || p.kind === 'coup' ? 1 : p.max;
  if (sel.includes(id)) sel = sel.filter(x => x !== id); else { sel.push(id); if (sel.length > max) sel.shift(); }
  renderPrompt(); renderScene();
}
function renderScene() {
  if (!scene || !S) return;
  const ids = S.players.map(p => p.id + p.name).join('|');
  if (ids !== seatIds) { seatIds = ids; scene.setPlayers(S.players); }
  const ix = new Map(S.players.map((p, i) => [p.id, i])), night = S.phase === 'night' || S.phase === 'lobby' || S.phase === 'reveal';
  const dead = new Set(S.players.map((p, i) => p.alive ? -1 : i).filter(i => i >= 0));
  const p = me.prompt, targets = (p && !p.done ? sel : p && p.choice ? [].concat(p.choice) : []).map(id => ix.get(id));
  if (p && p.votes) for (const tg of Object.values(p.votes).flat()) targets.push(ix.get(tg));
  let accused = S.accused ? ix.get(S.accused) : null; if (accused == null && S.tally) { const c = S.tally.count, top = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; if (top) accused = ix.get(top); }
  scene.view({night, dead, mayor: S.mayor ? ix.get(S.mayor) : null, accused,
    actors: p && p.kind === 'lovers' && me.lovers ? me.lovers.map(id => ({seat: ix.get(id), color: '#ff5c8a'})) : p && S.phase === 'night' ? [{seat: ix.get(me.id), color: rCol(me.role)}] : [],
    eyes: S.phase === 'night' && me.pack ? me.pack.filter(id => (byId(id) || {}).alive).map(id => ix.get(id)) : [],
    hearts: me.lovers ? me.lovers.filter(id => (byId(id) || {}).alive).map(id => ix.get(id)) : [],
    targets: S.sub === 'lovers' && me.lovers ? [] : targets.filter(i => i != null)});
  scene.autoRotate = S.phase === 'lobby';
}
if (scene) scene.onPick = i => { if (S && S.players[i]) toggleTarget(S.players[i].id); };

/* ---------- sound cues from state changes ---------- */
let lastTick = null;
const WOLF_SVG = '<svg viewBox="0 0 48 48"><path d="M10 8l6 12h16l6-12M16 20l-4 10 12 12 12-12-4-10"/><path d="M19 28h2M27 28h2"/></svg>', HEART_SVG = '<svg viewBox="0 0 48 48"><path d="M24 41C8 30 6 20 10 14c4-6 12-6 14 2 2-8 10-8 14-2 4 6 2 16-14 27Z"/></svg>';
function sounds(a, b) {
  if (!b || b.phase === 'lobby') { if (a && a.phase !== 'lobby') sfx.night(false); return; }
  const was = a || {phase: 'lobby'}, nowSub = b.phase + b.n + b.sub, prevSub = was.phase + was.n + was.sub, me2 = b.you;
  if (b.phase === 'reveal' && was.phase !== 'reveal') sfx.flip();
  if (b.phase === 'night' && (was.phase !== 'night' || was.n !== b.n)) sfx.night();
  if (nowSub !== prevSub) {
    if (b.phase === 'night' && b.sub === 'soi') setTimeout(() => sfx.howl(), 250);           // everyone hears the pack wake
    else if (b.sub === 'lovers' && me2.lovers) sfx.love();
    else if (b.phase === 'day' && b.sub === 'dawn') sfx.dawn();
    else if (me2.prompt && !me2.prompt.done && b.sub !== 'soi') sfx.turn();
  }
  const deaths = l => (l || []).filter(e => e[0] === 'death').length;
  if (a && deaths(b.log) > deaths(a.log)) setTimeout(() => sfx.toll(), b.sub === 'dawn' ? 1400 : 200);
  if (b.phase === 'end' && was.phase !== 'end') sfx.win();
}

/* ---------- timer + speaking indicators ---------- */
setInterval(() => {
  if (S && S.deadline && S.phase !== 'lobby' && S.phase !== 'end') { const s = Math.max(0, Math.ceil((S.deadline - Date.now() - offset) / 1000)); const el = $('#timer'); el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; el.classList.toggle('low', s <= 5);
    if (s <= 5 && s > 0 && s !== lastTick && me && me.prompt && !me.prompt.done && me.prompt.kind !== 'vote' && me.prompt.kind !== 'confirm') sfx.tick(); lastTick = s; }
  else $('#timer').textContent = '';
  if (S && me) { const sp = voice.speaking(); sfx.duck([...sp].some(id => id !== 'me')); document.querySelectorAll('#gPlayers li[data-id]').forEach(li => { const id = li.dataset.id; li.querySelector('.sp').classList.toggle('on', sp.has(id === me.id ? 'me' : id)); }); }
}, 250);

/* ---------- events ---------- */
let toastT = null;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 3200); }
const nameOk = () => { const n = $('#nameIn').value.trim(); if (!n) { $('#homeErr').textContent = t('err').name; return null; } store.set('ms_name', n); return n; };
$('#createBtn').onclick = () => { const n = nameOk(); if (n) { voice.unlock(); connect({t: 'create', name: n}); } };
$('#joinBtn').onclick = () => { const n = nameOk(); if (!n) return; const code = $('#codeIn').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(code)) { $('#homeErr').textContent = t('err').code; return; } voice.unlock(); connect({t: 'join', code, name: n}); };
$('#codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('#joinBtn').click(); });
$('#nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') ($('#codeIn').value.trim() ? $('#joinBtn') : $('#createBtn')).click(); });
$('#lobbyPlayers').onclick = e => { const b = e.target.closest('[data-kick]'); if (b) send({t: 'kick', id: b.dataset.kick}); };
$('#botBtn').onclick = () => send({t: 'bot'});
$('#autoBtn').onclick = () => sendSetup(null, null, true);   // the server picks the suggested line-up and follows the head count again
$('#infoAll').onclick = () => { if (infoOpen.size >= S.playable.length) infoOpen.clear(); else S.playable.forEach(id => infoOpen.add(id)); renderLobby(); };
$('#comp').onclick = e => { const inf = e.target.closest('[data-info]'); if (inf) { const id = inf.dataset.info; infoOpen.has(id) ? infoOpen.delete(id) : infoOpen.add(id); return renderLobby(); } const b = e.target.closest('[data-r]'); if (!b || b.disabled) return; const r = {...S.setup.roles}; r[b.dataset.r] = Math.max(0, (r[b.dataset.r] || 0) + +b.dataset.d); if (!r[b.dataset.r]) delete r[b.dataset.r]; $('#lobbyErr').textContent = ''; sendSetup(r); };
$('#timers').onchange = () => sendSetup();
$('#modeBox').onclick = e => { const b = e.target.closest('[data-mode]'); if (b && !b.disabled) { $('#lobbyErr').textContent = ''; send({t: 'setup', mode: b.dataset.mode}); } };
$('#startBtn').onclick = () => { $('#lobbyErr').textContent = ''; send({t: 'start'}); };
$('#copyBtn').onclick = async () => { const url = location.origin + '/?r=' + S.code; try { await navigator.clipboard.writeText(url); toast(t('copied')); } catch (e) { toast(url); } };
$('#prompt').onclick = e => {
  const ab = e.target.closest('[data-aid]');
  if (ab) { const op = ab.dataset.a, k = ((me.art || {}).tasks || []).find(x => x.op === op), id = ab.dataset.aid; if (!k) return; let s = (artSel[op] || []).slice(); if (s.includes(id)) s = s.filter(x => x !== id); else { s.push(id); if (s.length > k.n) s.shift(); } artSel[op] = s; return renderPrompt(); }
  const ap = e.target.closest('[data-art]'); if (ap) { const op = ap.dataset.art; send({t: 'art', op, targets: artSel[op] || []}); artSel[op] = []; return; }
  const tg = e.target.closest('[data-t]'); if (tg) return toggleTarget(tg.dataset.t);
  const sv = e.target.closest('[data-save]'); if (sv) { witchSave = witchSave === sv.dataset.save ? false : sv.dataset.save; return renderPrompt(); }
  if (e.target.closest('[data-infect]')) { infectOn = !infectOn; return renderPrompt(); }
  const cu = e.target.closest('[data-curse]'); if (cu) return send({t: 'act', curse: cu.dataset.curse === '0' ? false : cu.dataset.curse});
  const pk = e.target.closest('[data-peek]'); if (pk) return send({t: 'act', peek: pk.dataset.peek === '1'});
  if (e.target.closest('[data-ignite]')) return send({t: 'act', ignite: true});
  if (e.target.closest('[data-coup]')) return send({t: 'act', targets: sel.slice(0, 1)});
  if (e.target.closest('[data-mic]')) return $('#micBtn').click();
  if (e.target.closest('[data-ok]')) return send({t: 'act', ok: true});
  if (e.target.closest('[data-skip]')) return send({t: 'act', skip: true});
  if (e.target.closest('[data-blank]')) return send({t: 'act', blank: true});
  const uv = e.target.closest('[data-unvote]'); if (uv && !uv.disabled) return send({t: 'act', unvote: true});
  const cf = e.target.closest('[data-cf]'); if (cf) return send({t: 'act', choice: cf.dataset.cf});
  if (e.target.closest('[data-ready]')) { const mine = byId(me.id) || {}; return send({t: 'ready', on: !mine.ready}); }
  if (e.target.closest('[data-confirm]')) send({t: 'act', targets: sel, save: witchSave, infect: infectOn});
};
$('#myCard').onclick = () => { if (!me || !me.role) return; $('#bigCard').innerHTML = card(me.role); $('#revealArt').innerHTML = me.art ? aCard(me.art.card, me.art.state) : ''; $('#flip').classList.add('open'); $('#reveal').hidden = false; };
$('#reveal').onclick = () => { $('#reveal').hidden = true; };
$('#againBtn').onclick = () => send({t: 'lobby'});
$('#sndBtn').onclick = () => { sfx.on = !sfx.on; store.set('ms_sound', sfx.on ? '1' : '0'); if (sfx.on) { sfx.unlock(); sfx.turn(); if (S && S.phase === 'night') sfx.night(); } staticText(); };
$('#musBtn').onclick = () => { sfx.musicOn = !sfx.musicOn; store.set('ms_music', sfx.musicOn ? '1' : '0'); if (sfx.musicOn) sfx.music(trackFor(S)); staticText(); };
$('#skipBtn').onclick = () => send({t: 'skip'});
$('#leaveBtn').onclick = () => { send({t: 'leave'}); reset(); };
/* phone layout: hamburger menu and bottom sheets */
function setMenu(open) { document.body.classList.toggle('menu-open', open); $('#menuBtn').setAttribute('aria-expanded', String(open)); }
function setSheet(name) {
  document.body.dataset.sheet = name || '';
  document.querySelectorAll('#dock [data-sheet]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sheet === name)));
  if (name === 'feed' && !$('#chatBox').hidden) { unread = false; renderTabs(); }
}
$('#menuBtn').onclick = e => { e.stopPropagation(); setMenu(!document.body.classList.contains('menu-open')); };
$('#tools').addEventListener('click', e => { if (e.target.closest('.btn')) setTimeout(() => setMenu(false), 150); });
document.addEventListener('click', e => { if (document.body.classList.contains('menu-open') && !e.target.closest('#tools,#menuBtn')) setMenu(false); });
$('#dock').onclick = e => { const b = e.target.closest('[data-sheet]'); if (b) setSheet(document.body.dataset.sheet === b.dataset.sheet ? '' : b.dataset.sheet); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => setSheet(''));
addEventListener('keydown', e => { if (e.key === 'Escape') { setMenu(false); setSheet(''); } });
$('#langBtn').onclick = () => { lang = lang === 'vi' ? 'en' : 'vi'; store.set('ms_lang', lang); render(); renderChat(); };
$('#gfxBtn').onclick = () => { store.set('ms_low', low ? '0' : '1'); location.reload(); };
$('#micBtn').onclick = async () => { try { await voice.setMic(!voice.micOn); } catch (e) { toast(t('mic')); } staticText(); };
$('#tabLog').onclick = () => { $('#tabLog').setAttribute('aria-selected', 'true'); $('#tabChat').setAttribute('aria-selected', 'false'); $('#logList').hidden = false; $('#chatBox').hidden = true; };
$('#tabChat').onclick = () => { $('#tabChat').setAttribute('aria-selected', 'true'); $('#tabLog').setAttribute('aria-selected', 'false'); $('#logList').hidden = true; $('#chatBox').hidden = false; unread = false; renderTabs(); $('#chatIn').focus(); };
$('#denForm').onsubmit = e => { e.preventDefault(); const v = $('#denIn').value.trim(); if (v) { send({t: 'chat', text: v}); $('#denIn').value = ''; } };
$('#chatForm').onsubmit = e => { e.preventDefault(); const v = $('#chatIn').value.trim(); if (v) { send({t: 'chat', text: v}); $('#chatIn').value = ''; } };
document.addEventListener('click', () => { voice.unlock(); sfx.unlock(); }, {once: true});

window.MS_DEBUG = {voice, send, onState, get state() { return S; }, get scene() { return scene; }}; // for testing in the console
/* ---------- boot ---------- */
$('#nameIn').value = store.get('ms_name', '');
const qr = new URLSearchParams(location.search).get('r'); if (qr) $('#codeIn').value = qr.toUpperCase().slice(0, 4);
sfx.music('lobby'); // starts on the first click (browsers block sound before any interaction)
render();
if (sess.get('ms_code') && sess.get('ms_token')) connect();
}
