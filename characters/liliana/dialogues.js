(function attachLilianaDialogues(global) {
  "use strict";

  function assetUrlLocal(path) {
    if (
      typeof chrome !== "undefined" &&
      chrome.runtime &&
      typeof chrome.runtime.getURL === "function"
    ) {
      return chrome.runtime.getURL(path);
    }
    return path;
  }
  
  const LILIANA_DIALOGUES = Object.freeze({
    byPart: Object.freeze({
      head: Object.freeze({
        soft: Object.freeze([
          "Xoa đầu nhẹ thôi nhé, rối tóc tớ mất!",
          "Hôm nay cậu đang làm gì thế?",
          "Có chuyện gì vui kể tớ nghe với!",
        ]),
        neutral: Object.freeze([
          "Xoa vừa thôi nhé, tóc tớ hơi rối rồi.",
          "Cậu rảnh rồi hả? Kể tớ nghe chút đi.",
        ]),
        pouting: Object.freeze([
          "Hứ, giờ mới chịu xoa đầu à...",
          "Đừng chạm mạnh quá, tớ vẫn hơi dỗi đấy.",
        ]),
      }),
      ear: Object.freeze({
        soft: Object.freeze([
          "Tai tớ nhạy lắm đấy, đừng chạm bất ngờ vậy chứ!",
          "Nhột quá đi mất, cậu cố tình đúng không?",
          "Cần tớ đi cùng qua trang khác không?",
        ]),
        neutral: Object.freeze([
          "Tai tớ nhột thật đấy, nhẹ tay chút.",
          "Cậu định chọc tớ nữa à?",
        ]),
        pouting: Object.freeze([
          "Đừng có chạm vào tai tớ lúc này!",
          "Tớ không nghe đâu, cậu đang dỗ sai cách rồi.",
        ]),
      }),
      body: Object.freeze({
        soft: Object.freeze([
          "Đang xem gì mà chăm chú vậy?",
          "Cậu ngồi máy lâu rồi đấy, nghỉ mắt chút đi.",
          "Hôm nay gió mát quá, tớ muốn đi dạo quanh màn hình.",
        ]),
        neutral: Object.freeze([
          "Đang bận gì thế? Nhớ chớp mắt nghỉ ngơi nhé.",
          "Tớ vẫn ở đây chờ cậu đây.",
        ]),
        pouting: Object.freeze([
          "Bỏ mặc tớ lâu quá đấy...",
          "Hừ, ít ra cũng phải chú ý tới tớ chút chứ.",
        ]),
      }),
      tail: Object.freeze({
        soft: Object.freeze([
          "Đừng có chọc vào đuôi tớ chứ!",
          "Đuôi tớ không phải đồ chơi đâu nhé!",
          "Á! Chạm vào đuôi là tớ giật mình đấy!",
        ]),
        neutral: Object.freeze([
          "Đuôi tớ hơi nhạy cảm, chạm nhẹ thôi.",
          "Cậu thích đuôi tớ tới vậy sao?",
        ]),
        pouting: Object.freeze([
          "Cấm chạm đuôi! Tớ dỗi thật luôn đấy!",
          "Đừng có kéo đuôi tớ nữa!",
        ]),
      }),
      default: Object.freeze({
        soft: Object.freeze([
          "Hôm nay cậu đang làm gì thế?",
          "Có chuyện gì vui kể tớ nghe với!",
        ]),
        neutral: Object.freeze([
          "Tớ đây, cậu cần gì nào?",
          "Hôm nay mọi thứ ổn chứ?",
        ]),
        pouting: Object.freeze([
          "Hừ... gọi tớ có việc gì?",
          "Tớ vẫn đang giữ nếp nhăn trên trán đấy.",
        ]),
      }),
      compliment: Object.freeze({
        complimentBeauty: Object.freeze({
          soft: Object.freeze([
            "Cậu lại khen tớ xinh nữa rồi! Hehe, tớ thích lắm đó.",
            "Eh? Cậu làm tớ ngại mất rồi, đồ đáng ghét!",
            "Hửm, xem ra hôm nay cậu có mắt nhìn tốt đấy!",
          ]),
          neutral: Object.freeze([
            "Cảm ơn cậu nhé, nghe cũng mát lòng thật.",
            "Hihi, khen thêm chút nữa cũng được đó.",
          ]),
          pouting: Object.freeze([
            "Hứ, khen mỗi câu đó là định làm hòa hả?",
            "Thôi được rồi... nghe cũng tạm, nhưng chưa hết giận đâu.",
          ]),
        }),
        complimentTail: Object.freeze({
          soft: Object.freeze([
            "Cậu thích đuôi của tớ sao? Đuôi tớ mềm mại lắm đó!",
            "Đuôi của tớ đáng yêu lắm đúng không? Cậu có mắt nhìn đấy.",
            "Hihi~ Đừng nhìn đuôi tớ mãi thế, tớ ngại đó.",
          ]),
          neutral: Object.freeze([
            "Đuôi tớ lúc nào cũng được chăm kỹ mà.",
            "Cậu tinh ý đấy, đúng là điểm tự hào của tớ.",
          ]),
          pouting: Object.freeze([
            "Khen đuôi rồi lát lại chọc đúng không?",
            "Cứ giữ lời đấy nhé, đừng làm tớ thất vọng.",
          ]),
        }),
      }),
      gameEmotion: Object.freeze({
        bucketStarGame: Object.freeze({
          lose: Object.freeze([
            "Huhu... lần này tớ thua mất rồi...",
            "Không sao đâu, lần sau chúng ta sẽ thắng nhé!",
            "Tớ hơi buồn một chút... nhưng vẫn vui vì được chơi cùng cậu!",
            "Suýt chút nữa là lật kèo rồi, nghỉ tay rồi thử lại nha!",
          ]),
          win: Object.freeze([
            "Tuyệt vời!! Cậu thắng rồi!",
            "Oa! Cậu giỏi quá đi mất!",
            "Yeah! Chúng ta thắng rồi! Vui quá!",
            "Đỉnh thật sự! Sao rơi bao nhiêu cũng hứng sạch!",
          ]),
          catchStar: Object.freeze([
            "Yay! Cậu bắt được sao rồi!",
            "Hay quá! Tiếp tục phát huy nhé!",
            "Tuyệt quá! Cậu làm tốt lắm!",
            "Chuẩn không cần chỉnh, thêm một ngôi sao nữa kìa!",
          ]),
          missStar: Object.freeze([
            "A... tiếc quá, hụt mất rồi!",
            "Không sao đâu, thử lại nhé!",
            "Cố lên! Tớ tin cậu làm được mà!",
            "Bay sượt qua giỏ luôn rồi, canh góc lại nha!",
          ]),
        }),
      }),
    }),
    poke: Object.freeze({
      soft: Object.freeze([
        "Bấm nhiều quá rồi đấy nhé!",
        "Tay cậu nhanh thật đấy, nhưng chọc vừa thôi chứ!",
      ]),
      neutral: Object.freeze([
        "Chọc hoài là tớ không thèm nói chuyện đâu!",
        "Đừng bấm nữa mà, tớ chóng mặt rồi nè...",
      ]),
      pouting: Object.freeze([
        "Tớ dỗi thật đấy, đừng chọc nữa!",
        "Hứ, cậu cứ thế là tớ giận thật luôn đấy!",
      ]),
    }),
  });

  const LILIANA_SOUND = Object.freeze({
    bubbleSound: Object.freeze([
      new Audio(assetUrlLocal("sound/heh.mp3")),
      new Audio(assetUrlLocal("sound/ehh.mp3")),
      new Audio(assetUrlLocal("sound/laugh.mp3")),
    ]),
    complimentSound: Object.freeze([
      new Audio(assetUrlLocal("sound/ara-ara.mp3")),
      new Audio(assetUrlLocal("sound/chuckle.mp3")),
    ]),
    helloSound: new Audio(assetUrlLocal("sound/hello.mp3"))
    
  })

  global.LILIANA_SOUND = LILIANA_SOUND;
  global.LILIANA_DIALOGUES = LILIANA_DIALOGUES;
})(typeof window !== "undefined" ? window : globalThis);
