/* Ma Sói A1 — role & rule data, shared by server (require) and browser (window.MS_DATA).
   ready: true = the role has full game logic in server/game.js (all 23 roles now); false = listed only, not yet playable.
   Role roster and turn backbone follow the 25 roles and turn enum recovered from Agrou
   (analysis/FINDINGS.md §5). Names and texts are written fresh for Ma Sói A1.
   src: 'agrou' = the mechanic is known from Agrou strings/assets;
        'design' = Agrou only exposed the role name, so the ability is designed for Ma Sói A1. */
(function (root, f) { const d = f(); if (typeof module === 'object' && module.exports) module.exports = d; else root.MS_DATA = d; })(this, () => ({
teams: {
  v: {vi: 'Phe Làng', en: 'Village', c: '#3fb58f'},
  w: {vi: 'Phe Sói', en: 'Werewolves', c: '#e0473a'},
  s: {vi: 'Độc lập', en: 'Solo', c: '#ffb547'},
  x: {vi: 'Danh hiệu & trạng thái', en: 'Titles & states', c: '#8fa8ff'}
},
roles: [
  {id:'dan', t:'v', src:'agrou', ready:true, ic:'dan', vi:['Dân Làng','Không có năng lực đêm. Sức mạnh nằm ở lý lẽ và lá phiếu ban ngày.'], en:['Villager','No night power. Their weapon is argument and the daytime vote.']},
  {id:'tien', t:'v', src:'agrou', ready:true, ic:'eye', vi:['Tiên Tri','Mỗi đêm xem vai trò thật của một người.'], en:['Seer','Each night, learns one player’s true role.']},
  {id:'phu', t:'v', src:'agrou', ready:true, ic:'potion', vi:['Phù Thủy','Một bình cứu và một bình độc, mỗi loại dùng một lần trong ván.'], en:['Witch','One healing and one poison potion, each usable once per game.']},
  {id:'tho', t:'v', src:'agrou', ready:true, ic:'gun', vi:['Thợ Săn','Khi gục ngã, lập tức nổ súng hạ một người khác.'], en:['Hunter','When killed, immediately shoots another player.']},
  {id:'cup', t:'v', src:'agrou', ready:true, ic:'arrow', vi:['Thần Tình Yêu','Đêm đầu ghép đôi hai người, có thể ghép cả chính mình. Một người chết, người kia chết theo. Ghép hai người khác phe thì cặp đôi thành phe thứ ba.'], en:['Cupid','Night one: binds two lovers, possibly including themself. If one dies, so does the other. Lovers from different sides become a third team.']},
  {id:'bao', t:'v', src:'agrou', ready:true, ic:'shield', vi:['Bảo Vệ','Mỗi đêm che chắn một người khỏi Sói, không giữ cùng một người hai đêm liền.'], en:['Guard','Shields one player from wolves each night, never the same one twice running.']},
  {id:'qua', t:'v', src:'agrou', ready:true, ic:'crow', vi:['Quạ Đen','Mỗi đêm đánh dấu một người. Sáng hôm sau người đó mang sẵn 2 phiếu.'], en:['Raven','Marks a player each night. They start the next vote with 2 votes against them.']},
  {id:'be', t:'v', src:'agrou', ready:true, ic:'girl', vi:['Bé Gái','Được hé mắt nhìn trộm khi bầy Sói hành động, nhưng bị bắt gặp là mất mạng.'], en:['Little Girl','May peek while the wolves hunt, but dies if caught.']},
  {id:'dong', t:'v', src:'agrou', ready:true, ic:'candle', vi:['Thầy Đồng','Mỗi đêm gọi một hồn ma lên nói chuyện riêng bằng chat và mic. Không biết vai thật của hồn ma, họ có thể nói thật hoặc nói dối. Gọi lại người cũ cũng được.'], en:['Medium','Each night calls one ghost to talk privately by chat and mic. Does not learn their true role; the ghost may tell the truth or lie. Calling the same ghost again is allowed.']},
  {id:'goi', t:'v', src:'design', ready:true, ic:'skull', vi:['Pháp Sư Gọi Hồn','Một lần trong ván, gọi một người đã chết sống lại với vai cũ.'], en:['Necromancer','Once per game, raises one dead player with their old role.']},
  {id:'thu', t:'v', src:'design', ready:true, ic:'paw', vi:['Người Thuần Thú','Mỗi đêm thả linh thú canh một người. Nếu Sói tấn công người đó, linh thú chết thay một lần.'], en:['Tamer','Sends a spirit beast to guard a player. It dies in their place once if wolves strike.']},
  {id:'anh', t:'v', src:'agrou', ready:true, ic:'star', vi:['Người Có Tầm Ảnh Hưởng','Nhận nhiệm vụ bí mật mỗi ngày. Hoàn thành thì phiếu hôm sau tính gấp đôi.'], en:['Influencer','Gets a secret daily mission. Completing it doubles their next vote.']},
  {id:'phao', t:'v', src:'design', ready:true, ic:'bomb', vi:['Thợ Pháo','Nếu bị treo cổ, pháo nổ kéo theo hai người ngồi cạnh.'], en:['Blaster','If hanged, the fireworks go off and take both neighbours too.']},
  {id:'doc', t:'v', src:'agrou', ready:true, ic:'fist', vi:['Độc Tài','Một lần trong ván, đảo chính giữa buổi bỏ phiếu và tự xử một người. Trúng Sói thì lên làm Trưởng Làng, sai thì tự chết.'], en:['Dictator','Once per game seizes the vote and executes someone alone. Hit a wolf and become Mayor; miss and die.']},
  {id:'soi', t:'w', src:'agrou', ready:true, ic:'wolf', vi:['Ma Sói','Mỗi đêm cùng bầy chọn một nạn nhân.'], en:['Werewolf','Each night the pack chooses a victim.']},
  {id:'soicon', t:'w', src:'design', ready:true, ic:'cub', vi:['Sói Con','Thuộc phe Sói, săn cùng bầy. Khi Sói Con chết dù bằng cách nào, đêm kế tiếp cả bầy được cắn 2 người (chỉ một lần trong ván).'], en:['Wolf Cub','A Werewolf who hunts with the pack. If the cub dies in any way, the next night the pack bites two victims (once per game).']},
  {id:'soiden', t:'w', src:'design', ready:true, ic:'curse', c:'#c2417a', vi:['Sói Nguyền','Thức dậy riêng ngay sau bầy Sói và thấy con mồi bầy vừa chọn. Một lần trong ván, nguyền con mồi thành Ma Sói thay vì để nó chết.'], en:['Cursed Wolf','Wakes alone right after the pack and sees its chosen victim. Once per game, curses that victim into a Werewolf instead of letting them die.']},
  {id:'suong', t:'w', src:'design', ready:true, ic:'mist', vi:['Sói Sương Mù','Mỗi đêm phủ sương một người. Tiên Tri soi người đó chỉ thấy Dân Làng.'], en:['Mist Wolf','Shrouds a player each night. The Seer sees them as a Villager.']},
  {id:'gayme', t:'w', src:'agrou', ready:true, ic:'syringe', vi:['Sói Gây Mê','Mỗi đêm gây mê một người. Người đó mất năng lực đêm kế tiếp.'], en:['Anaesthetist Wolf','Sedates a player each night. They lose their next night power.']},
  {id:'trang', t:'s', src:'agrou', ready:true, ic:'moon', vi:['Sói Trắng','Săn cùng bầy, nhưng cứ hai đêm được hạ một Sói. Thắng khi còn một mình.'], en:['White Wolf','Hunts with the pack but kills a wolf every second night. Wins alone.']},
  {id:'than', t:'s', src:'agrou', ready:true, ic:'wing', vi:['Thiên Thần','Thắng ngay nếu là người chết đầu tiên của ván.'], en:['Angel','Wins at once if they are the first to die.']},
  {id:'sat', t:'s', src:'agrou', ready:true, ic:'knife', vi:['Sát Thủ','Mỗi đêm giết một người. Thắng khi là người sống sót cuối cùng.'], en:['Assassin','Kills one player each night. Wins as the last survivor.']},
  {id:'lua', t:'s', src:'agrou', ready:true, ic:'fire', vi:['Kẻ Phóng Hỏa','Mỗi đêm tưới dầu một người, hoặc châm lửa thiêu tất cả những ai đã bị tưới.'], en:['Pyromaniac','Each night douses a player in oil, or ignites everyone doused.']},
  {id:'ninja', t:'s', src:'agrou', ready:true, ic:'star4', vi:['Ninja','Mỗi đêm cấy độc một người. Độc phát tác sau hai đêm. Thắng khi còn một mình.'], en:['Ninja','Poisons a player each night; it takes effect two nights later. Wins alone.']},
  {id:'truong', t:'x', src:'agrou', ready:true, ic:'crown', vi:['Trưởng Làng','Được bầu ngày đầu. Phiếu tính đôi, quyết định khi hòa, chết thì chỉ định người kế nhiệm.'], en:['Mayor','Elected on day one. Vote counts double, breaks ties, names a successor on death.']},
  {id:'chet', t:'x', src:'agrou', ready:true, ic:'grave', vi:['Người Đã Khuất','Xem tiếp ván đấu bằng camera hồn ma, nói chuyện với các hồn ma khác. Thầy Đồng có thể gọi bạn lên nói chuyện ban đêm.'], en:['The Dead','Watch on through the ghost camera and talk with other ghosts. The Medium may call you up to talk at night.']}
],
/* turn order: backbone from Agrou's Tour enum (Cupidon → Voyante → Loups → Chasseur → Garde → Villageois),
   extra night roles slotted in; every night action resolves together at dawn */
phases: [
  {id:'cup', d:0, only:'n1', act:'cup', vi:['Thần Tình Yêu giương cung','Chọn hai người sẽ sống chết có nhau.'], en:['Cupid draws the bow','Pick two players who live and die together.']},
  {id:'tien', d:0, act:'tien', vi:['Tiên Tri mở mắt','Chọn một người để xem vai trò thật.'], en:['The Seer wakes','Pick a player to see their true role.']},
  {id:'soi', d:0, act:'soi', vi:['Bầy Sói săn mồi','Các Sói thống nhất một nạn nhân. Bé Gái có thể nhìn trộm.'], en:['The pack hunts','The wolves agree on a victim. The Little Girl may peek.']},
  {id:'trang', d:0, only:'even', act:'trang', vi:['Sói Trắng phản bầy','Đêm chẵn: Sói Trắng có thể hạ một Sói.'], en:['The White Wolf turns','Even nights: the White Wolf may kill a wolf.']},
  {id:'bao', d:0, act:'bao', vi:['Bảo Vệ canh gác','Chọn một người để che chắn. Kết quả tính lúc bình minh.'], en:['The Guard keeps watch','Pick a player to shield. Resolved at dawn.']},
  {id:'phu', d:0, act:'phu', vi:['Phù Thủy pha thuốc','Biết nạn nhân đêm nay: cứu, đầu độc ai đó, hoặc bỏ qua.'], en:['The Witch brews','Sees tonight’s victim: save, poison someone, or pass.']},
  {id:'solo', d:0, act:'lua', vi:['Phe độc lập ra tay','Sát Thủ, Kẻ Phóng Hỏa và Ninja lần lượt hành động.'], en:['The loners strike','Assassin, Pyromaniac and Ninja act in turn.']},
  {id:'qua', d:0, act:'qua', vi:['Quạ Đen kêu','Đánh dấu một người mang sẵn 2 phiếu sáng mai.'], en:['The Raven calls','Marks a player to start tomorrow’s vote on 2.']},
  {id:'dawn', d:1, vi:['Bình minh','Cả làng thức dậy. Ai chết đêm qua sẽ được công bố.'], en:['Dawn','The village wakes to learn who died in the night.']},
  {id:'mayor', d:1, only:'n1', vi:['Bầu Trưởng Làng','Cả làng bầu người giữ lá phiếu đôi.'], en:['Electing the Mayor','The village elects who holds the double vote.']},
  {id:'talk', d:1, vi:['Bàn bạc dưới gốc đa','Đồng hồ đếm ngược: buộc tội, bào chữa, lật bài.'], en:['Debate under the banyan','Countdown on: accuse, defend, reveal.']},
  {id:'vote', d:1, vi:['Bỏ phiếu treo cổ','Người nhiều phiếu nhất bị treo. Độc Tài có thể đảo chính.'], en:['The hanging vote','Most votes is hanged. The Dictator may stage a coup.']}
],
wins: [
  {t:'v', vi:'Phe Làng thắng khi không còn Sói và kẻ độc lập nào.', en:'Village wins when no wolves or loners remain.'},
  {t:'w', vi:'Phe Sói thắng khi số Sói bằng hoặc hơn số người còn lại.', en:'Werewolves win when they equal or outnumber everyone else.'},
  {t:'s', vi:'Sói Trắng, Sát Thủ, Ninja, Kẻ Phóng Hỏa thắng khi là người cuối cùng.', en:'White Wolf, Assassin, Ninja and Pyromaniac win as the last one standing.'},
  {t:'s', vi:'Thiên Thần thắng ngay khi là người chết đầu tiên.', en:'The Angel wins at once by dying first.'},
  {t:'v', vi:'Cặp đôi thắng nếu chỉ còn hai người họ sống sót. Nếu Thần Tình Yêu ghép hai người khác phe (ví dụ một Sói và một dân làng), họ thành phe thứ ba: không thắng cùng phe cũ, phe cũ cũng không thắng khi họ còn sống, và họ thắng khi chỉ còn họ với nhiều nhất một người khác.', en:'The lovers win if they are the last two alive. If Cupid binds two players from different sides (say a wolf and a villager), they become a third team: they no longer win with their old sides, neither side can win while they live, and they win once at most one other player is left.'},
  {t:'x', vi:'Hòa khi tất cả đều chết.', en:'A draw if everyone is dead.'}
],
rules: [
  {vi:'4 đến 12 người một bàn, ghế xếp tròn quanh đống lửa.', en:'4 to 12 players, seated in a ring around the fire.'},
  {vi:'Chủ phòng chọn đội hình, có thể cấm vai và lưu đội hình mẫu.', en:'The host builds the line-up, can ban roles and save presets.'},
  {vi:'Mỗi lượt có đồng hồ đếm ngược. Hết giờ thì bỏ qua.', en:'Every turn runs on a countdown. Time out means pass.'},
  {vi:'Người chết chuyển sang camera hồn ma và không được nói với người sống.', en:'The dead switch to a ghost camera and cannot talk to the living.'},
  {vi:'Hết ván có bảng tổng kết từng đêm và điểm từng người.', en:'Each game ends with a night-by-night recap and scores.'},
  {vi:'Voice chat theo khoảng cách ban ngày, tắt với người ngoài phe ban đêm.', en:'Proximity voice by day; muted across teams at night.'}
],
/* 12-seat demo line-up used by the preview scene */
demo: {
  names: ['An','Bình','Chi','Dũng','Hà','Khoa','Lan','Minh','Nga','Phúc','Quân','Tú'],
  seats: ['tien','dan','soi','tho','cup','dan','bao','soiden','phu','qua','trang','lua'],
  wolves: [2,7,10], lovers: [1,6], mayor: 0,
  events: [
    {n:1, at:'dawn', seat:5, r:'kill'}, {n:1, at:'vote', seat:11, r:'vote'},
    {n:2, at:'dawn', seat:1, r:'kill'}, {n:2, at:'dawn', seat:6, r:'love'}, {n:2, at:'dawn', seat:7, r:'white'}, {n:2, at:'vote', seat:2, r:'vote'},
    {n:3, at:'dawn', seat:3, r:'kill'}, {n:3, at:'dawn', seat:10, r:'hunt'}
  ],
  reasons: {
    kill: {vi:'bị Sói cắn', en:'killed by wolves'}, love: {vi:'chết theo người yêu', en:'died of heartbreak'},
    white: {vi:'bị Sói Trắng hạ', en:'slain by the White Wolf'}, hunt: {vi:'trúng đạn Thợ Săn', en:'shot by the Hunter'},
    vote: {vi:'bị treo cổ', en:'hanged by the village'}
  }
}
}));
