(function attachTinikoDialogues(global) {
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

  const TINIKO_DIALOGUES = Object.freeze({
    byPart: Object.freeze({
      head: Object.freeze({
        soft: Object.freeze([
          "Cũng biết giữ chừng mực đấy, xoa nhẹ thôi.",
          "Đầu tôi không phải chỗ để cậu thử độ kiên nhẫn đâu.",
        ]),
        neutral: Object.freeze([
          "Tạm chấp nhận. Cậu có việc gì à?",
          "Đừng làm xộc xệch tóc tôi.",
        ]),
        pouting: Object.freeze([
          "Bỏ tay ra. Tôi đang không có hứng.",
          "Cậu nghĩ chạm vào là tôi hết dỗi sao?",
        ]),
      }),
      ear: Object.freeze({
        soft: Object.freeze([
          "Đừng chạm vào tai tôi đột ngột như vậy.",
          "Hơi nhột... nhưng tôi cho qua lần này.",
        ]),
        neutral: Object.freeze([
          "Cậu cố tình đúng không?",
          "Chú ý cách cư xử chút đi.",
        ]),
        pouting: Object.freeze([
          "Đừng đụng vào tai tôi!",
          "Cậu càng trêu tôi càng bực đấy.",
        ]),
      }),
      body: Object.freeze({
        soft: Object.freeze([
          "Nhìn màn hình đủ chưa? Nghỉ tay chút đi.",
          "Hôm nay cậu làm việc cũng ra gì đấy.",
        ]),
        neutral: Object.freeze([
          "Tôi vẫn đang quan sát cậu đây.",
          "Đừng ngồi lì quá lâu.",
        ]),
        pouting: Object.freeze([
          "Giờ mới chịu để ý tới tôi à?",
          "Tôi không rảnh để làm nền đâu.",
        ]),
      }),
      tail: Object.freeze({
        soft: Object.freeze([
          "Giữ khoảng cách với đuôi tôi một chút.",
          "Chạm nhẹ thôi, đừng làm rối.",
        ]),
        neutral: Object.freeze([
          "Cậu tò mò hơi quá rồi đấy.",
          "Đuôi tôi không phải để giật qua giật lại.",
        ]),
        pouting: Object.freeze([
          "Tôi cảnh cáo rồi đấy, tránh xa đuôi tôi ra.",
          "Hứ, vô duyên vừa thôi chứ.",
        ]),
      }),
      default: Object.freeze({
        soft: Object.freeze([
          "Tôi nghe đây, có chuyện gì?",
          "Cứ nói thẳng đi, tôi không đoán mò đâu.",
        ]),
        neutral: Object.freeze([
          "Cậu cần gì?",
          "Tôi đang sẵn sàng rồi.",
        ]),
        pouting: Object.freeze([
          "Đừng gọi khi chưa nghĩ ra câu gì tử tế.",
          "Tôi vẫn đang dỗi đấy.",
        ]),
      }),
      compliment: Object.freeze({
        complimentKimono: Object.freeze({
          soft: Object.freeze([
            "Ít ra mắt thẩm mỹ của cậu cũng chưa hỏng hẳn. Bộ này hợp tôi thật.",
            "Cậu biết nhìn đấy, đường may này tôi chọn kỹ lắm.",
          ]),
          neutral: Object.freeze([
            "Cảm ơn. Cũng không tệ khi nghe cậu khen.",
            "Trang phục đẹp là nhờ người mặc thôi.",
          ]),
          pouting: Object.freeze([
            "Khen kimono để xoa dịu tôi à? Cũng... hơi có tác dụng.",
            "Đừng nói sáo rỗng, tôi nhìn ra ngay đấy.",
          ]),
        }),
        soothe: Object.freeze({
          soft: Object.freeze([
            "Được rồi, tôi nguôi giận rồi. Cậu cũng biết dỗ đấy.",
            "Nói nghe êm tai phết, lần này tôi bỏ qua.",
          ]),
          neutral: Object.freeze([
            "Tôi ghi nhận sự thành ý của cậu.",
            "Bớt căng thẳng lại đi, tôi đâu có ăn thịt cậu.",
          ]),
          pouting: Object.freeze([
            "Dỗ thế vẫn chưa đủ đâu, thử lại xem.",
            "Hừ... nghe cũng đỡ ngột ngạt hơn một chút.",
          ]),
        }),   
      }),
      tease: Object.freeze({
          soft: Object.freeze([
            "Cậu gan thật đấy, dám trêu tôi trước mặt luôn à?",
            "Cứ cười đi, lát nữa đừng cầu cứu tôi.",
          ]),
          neutral: Object.freeze([
            "Trò đùa nhạt nhẽo thật. Cậu hết bài rồi à?",
            "Tôi ghi sổ lại hết đấy nhé.",
          ]),
          pouting: Object.freeze([
            "Cậu thích chọc tôi lắm đúng không?!",
            "Đừng có quá trớn, tôi dỗi thật đấy!",
          ]),
        }),
    }),
    poke: Object.freeze({
      soft: Object.freeze([
        "Bấm vừa thôi, tôi không phải nút bấm giải trí.",
        "Cậu rảnh tay quá nhỉ?",
      ]),
      neutral: Object.freeze([
        "Chọc thêm nữa là tôi im lặng luôn đấy.",
        "Đổi cách tương tác đi cậu.",
      ]),
      pouting: Object.freeze([
        "Đủ rồi đấy! Tôi không muốn nói chuyện nữa.",
        "Cậu cứ tiếp tục đi, tôi nhớ mặt rồi.",
      ]),
    }),
  });

  const TINIKO_SOUND = Object.freeze({
    bubbleSound: Object.freeze([
      new Audio(assetUrlLocal("sound/heh.mp3")),
      new Audio(assetUrlLocal("sound/ehh.mp3")),
      new Audio(assetUrlLocal("sound/laugh.mp3")),
    ]),
    complimentSound: Object.freeze([
      new Audio(assetUrlLocal("sound/ara-ara.mp3")),
      new Audio(assetUrlLocal("sound/chuckle.mp3")),
    ]),
    tease: Object.freeze([
      new Audio(assetUrlLocal("sound/hmph1.mp3")),
      new Audio(assetUrlLocal("sound/hmph3.mp3")),
    ]),
    
  })

  global.TINIKO_SOUND = TINIKO_SOUND;
  global.TINIKO_DIALOGUES = TINIKO_DIALOGUES;
})(typeof window !== "undefined" ? window : globalThis);
