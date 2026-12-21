(() => {
  // src/config.js
  var LOGICAL_W = 480;
  var SECTOR_SIZE = 8;
  var SECTORS_PER_SIDE = 6;
  var MAX_GRID_SIZE = SECTOR_SIZE * SECTORS_PER_SIDE;
  var GRID_SIZE = MAX_GRID_SIZE;
  var BASE_GRID_SIZE = SECTOR_SIZE * 2;
  var CORE_OFFSET = SECTOR_SIZE * 2;
  var ISO_TW = 32;
  var ISO_TH = 16;
  var DEFAULT_ZOOM = 0.88;
  var MIN_ZOOM = 0.24;
  var MAX_ZOOM = 2.2;
  var GUIDELINE_REWARD = 500;
  var CORE_SECTOR_IDS = ["2,2", "3,2", "2,3", "3,3"];
  var LAND_SECTORS = [
    // ---- 内环扩建带（Ring 1：环绕中心 16×16 主城区的 12 个近郊行政区）----
    { id: "2,1", sx: 2, sy: 1, ring: 1, cost: 900, reqTier: 1, badge: "\u{1F332}", name: "\u5317\u9E93\u677E\u6797\u65B0\u533A", desc: "\u4E3B\u57CE\u6B63\u5317\u7684\u6E05\u65B0\u677E\u6797\u7F13\u5761\u5E73\u5730\uFF0C\u9002\u5408\u62D3\u5C55\u82B1\u56ED\u793E\u533A\u3001\u5B66\u5E9C\u4E0E\u6E05\u6D01\u98CE\u7535\u3002" },
    { id: "3,1", sx: 3, sy: 1, ring: 1, cost: 900, reqTier: 1, badge: "\u{1F52C}", name: "\u5317\u57CE\u79D1\u521B\u9AD8\u5730", desc: "\u7D27\u90BB\u4E2D\u5FC3\u57CE\u533A\u5317\u7FFC\u7684\u5F00\u9614\u53F0\u5730\uFF0C\u4EA4\u901A\u4FBF\u6377\uFF0C\u6781\u9002\u5408\u5E03\u5C40\u79D1\u6280\u4EA7\u4E1A\u56ED\u4E0E\u8F7B\u8F68\u5317\u7EBF\u3002" },
    { id: "1,2", sx: 1, sy: 2, ring: 1, cost: 900, reqTier: 1, badge: "\u{1F6E3}", name: "\u897F\u95E8\u8FCE\u5BBE\u8D70\u5ECA", desc: "\u9AD8\u901F\u5165\u57CE\u95E8\u6237\u6240\u5728\u7684\u897F\u7FFC\u5E73\u539F\uFF0C\u6700\u9002\u5408\u89C4\u5212\u57CE\u5E02\u5FEB\u901F\u8DEF\u4E92\u901A\u3001\u67A2\u7EBD\u5546\u5708\u4E0E\u7269\u6D41\u56ED\u3002" },
    { id: "4,2", sx: 4, sy: 2, ring: 1, cost: 950, reqTier: 1, badge: "\u{1F3D9}", name: "\u4E1C\u5CB8\u4E2D\u592E\u5546\u52A1\u533A", desc: "\u8DE8\u8D8A\u6CB3\u5CB8\u5411\u4E1C\u5EF6\u5C55\u7684\u7E41\u534E\u5546\u8D38\u65B0\u533A\uFF0C\u6781\u4F73\u7684\u6469\u5929 CBD\u3001\u94C1\u8DEF\u5927\u6865\u4E0E\u5730\u94C1\u67A2\u7EBD\u9009\u5740\uFF01" },
    { id: "1,3", sx: 1, sy: 3, ring: 1, cost: 950, reqTier: 1, badge: "\u{1F3E1}", name: "\u897F\u90CA\u82B1\u56ED\u65B0\u57CE", desc: "\u80CC\u9760\u7EFF\u6797\u3001\u9762\u5411\u5357\u5CB8\u7684\u5B81\u9759\u5B9C\u5C45\u5E26\uFF0C\u9002\u5408\u8FDE\u7247\u4F4E\u5BC6\u6CF3\u6C60\u522B\u5885\u4E0E\u793E\u533A\u516C\u56ED\u7FA4\u3002" },
    { id: "4,3", sx: 4, sy: 3, ring: 1, cost: 1050, reqTier: 1, badge: "\u{1F686}", name: "\u4E1C\u57CE\u94C1\u8DEF\u67A2\u7EBD\u533A", desc: "\u6CB3\u4E1C\u5CB8\u5F00\u9614\u4EA4\u901A\u8179\u5730\uFF0C\u53EF\u627F\u63A5\u8DE8\u6CB3\u53CC\u5411\u94C1\u8DEF\u5E72\u7EBF\u4E0E\u9AD8\u67B6\u8F7B\u8F68\u6362\u4E58\u4E2D\u5FC3\u3002" },
    { id: "2,4", sx: 2, sy: 4, ring: 1, cost: 1e3, reqTier: 1, badge: "\u{1F30A}", name: "\u6674\u6E7E\u6EE8\u6D77\u524D\u6EE9", desc: "\u4E3B\u57CE\u6B63\u5357\u7684\u4EB2\u6C34\u666F\u89C2\u8D70\u5ECA\uFF0C\u9002\u5408\u5E03\u7F6E\u6D77\u6EE8\u5927\u9053\u3001\u5E02\u6C11\u5E7F\u573A\u3001\u6D77\u6D0B\u9986\u4E0E\u6C34\u4E0A\u4E50\u56ED\u3002" },
    { id: "3,4", sx: 3, sy: 4, ring: 1, cost: 1100, reqTier: 1, badge: "\u26F5", name: "\u5357\u6E7E\u6E38\u8247\u534A\u5C9B", desc: "\u6BD7\u90BB\u5185\u6E7E\u4E0E\u6C34\u5CB8\u7684\u6D3B\u529B\u4F11\u95F2\u533A\uFF0C\u4E34\u6C34\u6CF5\u7AD9\u3001\u5929\u9645\u5927\u9152\u5E97\u4E0E\u5EA6\u5047\u522B\u5885\u6536\u76CA\u7206\u68DA\u3002" },
    { id: "1,1", sx: 1, sy: 1, ring: 1, cost: 1300, reqTier: 2, badge: "\u26F0", name: "\u897F\u5317\u7FE0\u5CAD\u516C\u56ED\u533A", desc: "\u82CD\u677E\u73AF\u62B1\u7684\u897F\u5317\u751F\u6001\u9AD8\u5730\uFF0C\u5929\u7136\u9694\u7EDD\u5DE5\u4E1A\u70DF\u5C18\uFF0C\u9002\u5408\u6253\u9020\u751F\u6001\u4F4F\u533A\u4E0E\u5149\u4F0F\u77E9\u9635\u3002" },
    { id: "4,1", sx: 4, sy: 1, ring: 1, cost: 1350, reqTier: 2, badge: "\u{1F393}", name: "\u4E1C\u5317\u5927\u5B66\u57CE", desc: "\u8DE8\u6CB3\u4E1C\u5317\u5CB8\u7684\u5B81\u9759\u4E66\u9999\u65B0\u533A\uFF0C\u9002\u5408\u5EFA\u8BBE\u7406\u5DE5\u5B66\u9662\u3001\u96F6\u78B3\u79D1\u521B\u8C37\u4E0E\u9AD8\u67B6\u8F7B\u8F68\u73AF\u7EBF\u3002" },
    { id: "1,4", sx: 1, sy: 4, ring: 1, cost: 1350, reqTier: 2, badge: "\u{1F3A1}", name: "\u897F\u5357\u6EE8\u6D77\u6587\u5A31\u57CE", desc: "\u9762\u5411\u5357\u6E7E\u7684\u9633\u5149\u6D3B\u529B\u65B0\u57CE\uFF0C\u9002\u5408\u843D\u6237\u4F53\u80B2\u4E2D\u5FC3\u3001\u84DD\u9986\u7ADE\u6280\u573A\u4E0E\u5927\u578B\u6587\u65C5\u7EFC\u5408\u4F53\u3002" },
    { id: "4,4", sx: 4, sy: 4, ring: 1, cost: 1500, reqTier: 2, badge: "\u2728", name: "\u7480\u74A8\u4E1C\u6E7E\u5C9B\u5FC3", desc: "\u6C34\u5CB8\u4EA4\u6C47\u7684\u9EC4\u91D1\u4E1C\u5357\u8282\u70B9\uFF0C\u89C6\u91CE\u5B8F\u9614\uFF0C\u662F\u8DE8\u6D77\u5927\u6865\u4E0E\u6469\u5929\u7FA4\u843D\u7684\u7EDD\u4F73\u821E\u53F0\u3002" },
    // ---- 外环大都会扩建带（Ring 2：48×48 宏观大都会外围 20 个战略行政区）----
    { id: "0,0", sx: 0, sy: 0, ring: 2, cost: 1800, reqTier: 3, badge: "\u{1F3D4}", name: "\u96EA\u677E\u5317\u5CF0\u4FDD\u62A4\u533A", desc: "\u57CE\u5E02\u897F\u5317\u89D2\u7684\u9AD8\u5C71\u6797\u6D77\uFF0C\u9002\u5408\u96F6\u78B3\u98CE\u7535\u8D70\u5ECA\u4E0E\u9759\u8C27\u5C71\u666F\u5EA6\u5047\u6751\u3002" },
    { id: "1,0", sx: 1, sy: 0, ring: 2, cost: 1700, reqTier: 3, badge: "\u{1F32C}", name: "\u5317\u98CE\u80FD\u6E90\u8D70\u5ECA", desc: "\u5E38\u5E74\u98CE\u529B\u5145\u6C9B\u7684\u5317\u90E8\u4E18\u9675\u5E26\uFF0C\u96C6\u4E2D\u90E8\u7F72\u98CE\u7535\u3001\u5149\u4F0F\u4E0E\u805A\u53D8\u7A79\u9876\u7684\u7406\u60F3\u80FD\u6E90\u57FA\u5730\u3002" },
    { id: "2,0", sx: 2, sy: 0, ring: 2, cost: 1700, reqTier: 3, badge: "\u{1F682}", name: "\u5317\u95E8\u57CE\u9645\u94C1\u8DEF\u6E2F", desc: "\u9762\u5411\u5317\u65B9\u8179\u5730\u7684\u57CE\u9645\u94C1\u8DEF\u8D27\u8FD0\u4E0E\u5BA2\u8FD0\u95E8\u6237\uFF0C\u8D2F\u901A\u5357\u5317\u5927\u52A8\u8109\u3002" },
    { id: "3,0", sx: 3, sy: 0, ring: 2, cost: 1750, reqTier: 3, badge: "\u{1F9EA}", name: "\u4E91\u8C37\u672A\u6765\u79D1\u5B66\u57CE", desc: "\u5317\u90E8\u9AD8\u65B0\u79D1\u7814\u8179\u5730\uFF0C\u53EF\u5BB9\u7EB3\u8D85\u5927\u578B\u96F6\u78B3\u79D1\u521B\u96C6\u7FA4\u4E0E\u9AD8\u7AEF\u7814\u53D1\u603B\u90E8\u3002" },
    { id: "4,0", sx: 4, sy: 0, ring: 2, cost: 1800, reqTier: 3, badge: "\u{1F33F}", name: "\u4E1C\u5CAD\u751F\u6001\u690D\u7269\u5E26", desc: "\u4E1C\u5317\u6C34\u5CB8\u5C71\u6797\u76F8\u6620\u7684\u7EFF\u8272\u751F\u6001\u5ECA\u9053\uFF0C\u4E3A\u4E1C\u90E8\u65B0\u57CE\u63D0\u4F9B\u5929\u7136\u7A7A\u6C14\u5C4F\u969C\u3002" },
    { id: "5,0", sx: 5, sy: 0, ring: 2, cost: 2100, reqTier: 3, badge: "\u{1F985}", name: "\u65ED\u65E5\u4E1C\u5CF0\u9AD8\u5730", desc: "\u7248\u56FE\u4E1C\u5317\u89D2\u5236\u9AD8\u70B9\uFF0C\u4FEF\u77B0\u5927\u6CB3\u5165\u6D77\u53E3\uFF0C\u9002\u5408\u6807\u5FD7\u6027\u89C2\u5149\u5854\u4E0E\u80FD\u6E90\u7A79\u9876\u3002" },
    { id: "0,1", sx: 0, sy: 1, ring: 2, cost: 1750, reqTier: 3, badge: "\u{1F3ED}", name: "\u897F\u5CAD\u667A\u9020\u56ED\u533A", desc: "\u8FDC\u79BB\u4E3B\u57CE\u6838\u5FC3\u7684\u897F\u90E8\u91CD\u5DE5\u4E0E\u73B0\u4EE3\u667A\u9020\u8D70\u5ECA\uFF0C\u914D\u9AD8\u901F\u4E13\u9053\u9AD8\u6548\u5916\u8FD0\u3002" },
    { id: "5,1", sx: 5, sy: 1, ring: 2, cost: 1900, reqTier: 3, badge: "\u{1F3E2}", name: "\u4E1C\u90CA\u56FD\u9645\u603B\u90E8\u6E7E", desc: "\u5BBD\u9614\u89C4\u6574\u7684\u4E1C\u90E8\u5E73\u539F\u8179\u5730\uFF0C\u53EF\u6253\u9020\u7B2C\u4E8C\u526F\u4E2D\u5FC3 CBD \u4E0E\u8F68\u9053\u6362\u4E58\u7F51\u3002" },
    { id: "0,2", sx: 0, sy: 2, ring: 2, cost: 1700, reqTier: 3, badge: "\u{1F6A7}", name: "\u897F\u90E8\u9AD8\u901F\u7ACB\u4EA4\u6E2F", desc: "\u5BF9\u63A5\u533A\u57DF\u6D32\u9645\u9AD8\u901F\u516C\u8DEF\u7684\u8D85\u7EA7\u7ACB\u4EA4\u95E8\u6237\uFF0C\u91CA\u653E\u5168\u5E02\u7269\u6D41\u4E0E\u901A\u52E4\u6F5C\u80FD\u3002" },
    { id: "5,2", sx: 5, sy: 2, ring: 2, cost: 1950, reqTier: 3, badge: "\u{1F684}", name: "\u4E1C\u7AD9\u9AD8\u94C1\u65B0\u57CE", desc: "\u9762\u5411\u4E1C\u6D77\u7684\u73B0\u4EE3\u9AD8\u94C1\u4E0E\u8DE8\u6D77\u8F68\u4EA4\u65B0\u57CE\uFF0C\u62C9\u52A8\u4E1C\u7FFC\u5168\u57DF\u7E41\u8363\u817E\u98DE\u3002" },
    { id: "0,3", sx: 0, sy: 3, ring: 2, cost: 1750, reqTier: 3, badge: "\u{1F68C}", name: "\u897F\u5357\u7EFC\u5408\u4EA4\u901A\u6E2F", desc: "\u8FDE\u63A5\u897F\u90CA\u4E0E\u5357\u6E7E\u7684\u590D\u5408\u4EA4\u901A\u67A2\u7EBD\uFF0C\u9002\u5408\u6362\u4E58\u7AD9\u4E0E\u5927\u578B\u5546\u4E1A\u7EFC\u5408\u4F53\u3002" },
    { id: "5,3", sx: 5, sy: 3, ring: 2, cost: 2100, reqTier: 3, badge: "\u2693", name: "\u4E1C\u65B9\u6DF1\u6C34\u822A\u8FD0\u6E2F", desc: "\u6FD2\u4E34\u4E1C\u6D77\u6DF1\u6C34\u6E7E\u7684\u56FD\u9645\u822A\u8FD0\u4E0E\u4E34\u6E2F\u4EA7\u4E1A\u533A\uFF0C\u5750\u62E5\u5929\u7136\u6EE8\u6C34\u589E\u4EA7\u4F18\u52BF\u3002" },
    { id: "0,4", sx: 0, sy: 4, ring: 2, cost: 1850, reqTier: 3, badge: "\u{1F3D6}", name: "\u897F\u6E7E\u65E5\u843D\u957F\u6EE9", desc: "\u7EF5\u957F\u7EC6\u817B\u7684\u897F\u90E8\u9EC4\u91D1\u6C99\u6EE9\uFF0C\u65E5\u843D\u6D77\u666F\u522B\u5885\u4E0E\u6EE8\u6D77\u6E38\u4E50\u5E26\u7EDD\u4F73\u9009\u5740\u3002" },
    { id: "5,4", sx: 5, sy: 4, ring: 2, cost: 2300, reqTier: 4, badge: "\u{1F5FC}", name: "\u7FE1\u7FE0\u706F\u5854\u6D77\u5CAC", desc: "\u6A2A\u8DE8\u4E1C\u6D77\u4E0E\u5357\u6E7E\u7684\u53CC\u9762\u6D77\u666F\u5CAC\u89D2\uFF0C\u5929\u9645\u7EBF\u89C2\u5149\u5730\u6807\u7684\u8363\u8000\u821E\u53F0\u3002" },
    { id: "0,5", sx: 0, sy: 5, ring: 2, cost: 2200, reqTier: 4, badge: "\u{1F305}", name: "\u897F\u5357\u73CA\u745A\u6D77\u89D2", desc: "\u897F\u5357\u7AEF\u851A\u84DD\u6D77\u5CB8\u7EBF\uFF0C\u9759\u8C27\u4F18\u96C5\u7684\u5EA6\u5047\u5929\u5802\u4E0E\u6D77\u4E0A\u89C2\u666F\u8D70\u5ECA\u3002" },
    { id: "1,5", sx: 1, sy: 5, ring: 2, cost: 2200, reqTier: 4, badge: "\u{1F334}", name: "\u68D5\u6988\u5EA6\u5047\u6E7E\u7554", desc: "\u9633\u5149\u707F\u70C2\u7684\u5357\u90E8\u6EE8\u6D77\u957F\u5ECA\uFF0C\u9002\u5408\u6C34\u4E0A\u4E50\u56ED\u3001\u6D77\u6D0B\u9986\u4E0E\u5929\u9645\u5927\u9152\u5E97\u96C6\u7FA4\u3002" },
    { id: "2,5", sx: 2, sy: 5, ring: 2, cost: 2400, reqTier: 4, badge: "\u{1F6A2}", name: "\u5357\u6E7E\u56FD\u9645\u90AE\u8F6E\u6E2F", desc: "\u76F4\u9762\u4E3B\u822A\u9053\u7684\u6EE8\u6D77\u6587\u65C5\u95E8\u6237\uFF0C\u4E3A\u5927\u90FD\u4F1A\u5E26\u6765\u6E90\u6E90\u4E0D\u65AD\u7684\u56FD\u9645\u6E38\u5BA2\u3002" },
    { id: "3,5", sx: 3, sy: 5, ring: 2, cost: 2500, reqTier: 4, badge: "\u{1F309}", name: "\u8DE8\u6D77\u5927\u6865\u5357\u5CAC", desc: "\u8FDE\u63A5\u4E3B\u6E7E\u4E0E\u5916\u6D77\u7684\u58EE\u4E3D\u8DE8\u6D77\u901A\u9053\u67A2\u7EBD\uFF0C\u9002\u5408\u6253\u9020\u9707\u64BC\u5730\u6807\u6D77\u6E7E\u5929\u9645\u7EBF\u3002" },
    { id: "4,5", sx: 4, sy: 5, ring: 2, cost: 2700, reqTier: 4, badge: "\u{1F48E}", name: "\u661F\u6D77\u660E\u73E0\u534A\u5C9B", desc: "\u5357\u6E7E\u6700\u7480\u74A8\u7684\u6EE8\u6D77\u660E\u73E0\u5730\u6BB5\uFF0C\u6C47\u805A\u9876\u7EA7\u8C6A\u5B85\u3001\u6587\u5316\u5730\u6807\u4E0E\u73AF\u6E7E\u8F7B\u8F68\u3002" },
    { id: "5,5", sx: 5, sy: 5, ring: 2, cost: 3200, reqTier: 4, badge: "\u{1F451}", name: "\u5929\u9645\u4F20\u5947\u7EC8\u6781\u5CAC", desc: "48\xD748 \u5B8F\u89C2\u5927\u90FD\u4F1A\u7248\u56FE\u7684\u7EC8\u6781\u6EE8\u6D77\u660E\u73E0\uFF0C\u53CC\u9762\u89C2\u6D77\uFF0C\u89C1\u8BC1\u56FD\u9645\u540D\u57CE\u4F20\u5947\u5C01\u9876\uFF01" }
  ].map((sec) => ({
    ...sec,
    x0: sec.sx * SECTOR_SIZE,
    y0: sec.sy * SECTOR_SIZE,
    x1: (sec.sx + 1) * SECTOR_SIZE - 1,
    y1: (sec.sy + 1) * SECTOR_SIZE - 1
  }));
  var LAND_SECTOR_BY_ID = Object.fromEntries(LAND_SECTORS.map((s) => [s.id, s]));
  var SAVE_KEY = "pocket-mayor-save-v1";
  var DAY_DURATION = 3.6;
  var CATEGORIES = [
    { id: "roads", name: "\u9053\u8DEF", icon: "\u{1F6E3}", color: "#64748B" },
    { id: "transit", name: "\u8F68\u4EA4", icon: "\u{1F686}", color: "#0EA5E9" },
    { id: "zones", name: "\u5206\u533A", icon: "\u{1F3D8}", color: "#10B981" },
    { id: "utilities", name: "\u6C34\u7535", icon: "\u26A1", color: "#F59E0B" },
    { id: "services", name: "\u670D\u52A1", icon: "\u{1F3E5}", color: "#EF4444" },
    { id: "leisure", name: "\u6587\u5A31", icon: "\u{1F333}", color: "#22C55E" },
    { id: "landmarks", name: "\u5730\u6807", icon: "\u{1F5FC}", color: "#A855F7" }
  ];
  var OVERLAY_MODES = [
    { id: "normal", name: "\u5B9E\u666F", short: "\u5B9E\u666F", color: "#38BDF8" },
    { id: "transit", name: "\u4EA4\u901A\u8F68\u4EA4", short: "\u8F68\u4EA4", color: "#0EA5E9" },
    { id: "power", name: "\u7535\u7F51", short: "\u7535\u529B", color: "#FBBF24" },
    { id: "water", name: "\u6C34\u7F51", short: "\u6C34\u52A1", color: "#38BDF8" },
    { id: "services", name: "\u670D\u52A1", short: "\u670D\u52A1", color: "#F87171" },
    { id: "landvalue", name: "\u5730\u4EF7", short: "\u5730\u4EF7", color: "#F59E0B" },
    { id: "pollution", name: "\u751F\u6001", short: "\u751F\u6001", color: "#A3E635" },
    { id: "happiness", name: "\u5E78\u798F", short: "\u5E78\u798F", color: "#34D399" }
  ];
  var CITY_GRADES = [
    { grade: "S", min: 85, title: "\u4E16\u754C\u7406\u60F3\u540D\u57CE", color: "#FBBF24" },
    { grade: "A", min: 72, title: "\u5B9C\u5C45\u6807\u6746\u90FD\u5E02", color: "#34D399" },
    { grade: "B", min: 58, title: "\u7A33\u5065\u6210\u957F\u65B0\u57CE", color: "#38BDF8" },
    { grade: "C", min: 0, title: "\u8D77\u6B65\u89C4\u5212\u5C0F\u9547", color: "#94A3B8" }
  ];
  var BUILDING_STYLES = {
    road: { arch: "\u73B0\u4EE3\u6CA5\u9752\u57CE\u5E02\u5E72\u9053", badge: "\u{1F6E3}", theme: "#475569", soft: "#1E293B", sound: "road", uxRole: "transit" },
    avenue: { arch: "\u6CD5\u5F0F\u68A7\u6850\u6797\u836B\u5927\u9053", badge: "\u{1F33F}", theme: "#10B981", soft: "#064E3B", sound: "leisure", uxRole: "transit" },
    highway: { arch: "\u53CC\u5411\u56DB\u8F66\u9053\u9AD8\u67B6\u5FEB\u901F\u8DEF", badge: "\u{1F6A7}", theme: "#F97316", soft: "#7C2D12", sound: "road", uxRole: "transit" },
    bus_stop: { arch: "\u73BB\u7483\u62F1\u9876 TOD \u516C\u4EA4\u67A2\u7EBD", badge: "\u{1F68C}", theme: "#0284C7", soft: "#0C4A6E", sound: "service", uxRole: "transit" },
    metro_track: { arch: "\u9AD8\u67B6/\u5730\u4E0B\u90FD\u5E02\u8F7B\u8F68\u7EBF", badge: "\u{1F69D}", theme: "#06B6D4", soft: "#164E63", sound: "road", uxRole: "transit" },
    metro_station: { arch: "\u73B0\u4EE3\u73BB\u7483\u9AD8\u67B6\u8F7B\u8F68\u7AD9", badge: "\u{1F687}", theme: "#0EA5E9", soft: "#0C4A6E", sound: "service", uxRole: "transit" },
    rail_track: { arch: "\u8DE8\u6CB3\u9AD8\u67B6/\u96A7\u9053\u53CC\u5411\u94C1\u8DEF", badge: "\u{1F6E4}", theme: "#60A5FA", soft: "#1E3A8A", sound: "road", uxRole: "transit" },
    rail_hub: { arch: "\u83F1\u5F62\u73BB\u7483\u7A79\u9876\u5E02\u4E2D\u5FC3\u706B\u8F66\u7AD9", badge: "\u{1F689}", theme: "#38BDF8", soft: "#082F49", sound: "landmark", uxRole: "transit" },
    residential: {
      arch: "\u7530\u56ED\u6D0B\u623F \xB7 \u6B27\u9646\u7EA2\u7816 \xB7 \u5782\u76F4\u68EE\u6797",
      lvArch: ["\u7530\u56ED\u7EA2\u9876\u53CC\u62FC\u6D0B\u623F", "\u6B27\u9646\u7EA2\u7816\u82B1\u56ED\u516C\u5BD3", "\u5782\u76F4\u68EE\u6797\u7A7A\u4E2D\u4E91\u7B51"],
      badge: "\u{1F3E1}",
      theme: "#10B981",
      soft: "#064E3B",
      sound: "residential",
      uxRole: "residential"
    },
    villa: {
      arch: "\u5730\u4E2D\u6D77\u6CF3\u6C60\u82B1\u56ED\u522B\u5885",
      lvArch: ["\u5730\u4E2D\u6D77\u82B1\u56ED\u6CF3\u6C60\u6D0B\u623F", "\u8F7B\u5962\u53CC\u5C42\u5EAD\u9662\u522B\u5885", "\u79C1\u4EAB\u6CF3\u6C60\u6D77\u666F\u5E84\u56ED"],
      badge: "\u{1F3D6}",
      theme: "#0D9488",
      soft: "#134E4A",
      sound: "residential",
      uxRole: "residential"
    },
    commercial: {
      arch: "\u6587\u521B\u8857\u94FA \xB7 \u73BB\u7483\u5546\u8857 \xB7 \u53CC\u5B50 CBD",
      lvArch: ["\u8857\u89D2\u5496\u5561\u6587\u521B\u5546\u94FA", "\u73BB\u7483\u5E55\u5899\u6F6E\u6D41\u5546\u573A", "\u505C\u673A\u576A\u6D41\u7EBF\u91D1\u878D\u53CC\u5854"],
      badge: "\u{1F3EC}",
      theme: "#3B82F6",
      soft: "#1E3A8A",
      sound: "commercial",
      uxRole: "commercial"
    },
    industrial: {
      arch: "\u7EA2\u7816\u5DE5\u574A \xB7 \u7CBE\u5BC6\u667A\u9020 \xB7 \u751F\u6001\u79D1\u521B",
      lvArch: ["\u7EA2\u7816\u84B8\u6C7D\u5236\u9020\u5DE5\u574A", "\u94F6\u84DD\u952F\u9F7F\u7CBE\u5BC6\u667A\u9020\u5382", "\u96F6\u78B3\u5782\u76F4\u751F\u6001\u79D1\u521B\u8C37"],
      badge: "\u{1F3ED}",
      theme: "#F59E0B",
      soft: "#78350F",
      sound: "industrial",
      uxRole: "industrial"
    },
    wind_turbine: { arch: "\u5317\u6B27\u6781\u7B80\u767D\u8272\u98CE\u7535\u5854", badge: "\u{1F32C}", theme: "#38BDF8", soft: "#0C4A6E", sound: "power", uxRole: "power" },
    substation: { arch: "\u9AD8\u538B\u94A2\u67B6\u7535\u7F51\u67A2\u7EBD\u53D8\u7535\u7AD9", badge: "\u{1F50C}", theme: "#F59E0B", soft: "#78350F", sound: "power", uxRole: "power" },
    solar_plant: { arch: "\u84DD\u6676\u5149\u4F0F\u77E9\u9635\u7535\u7AD9", badge: "\u2600", theme: "#2563EB", soft: "#1E3A8A", sound: "power", uxRole: "power" },
    power_plant: { arch: "\u5DE5\u4E1A\u7EA2\u767D\u53CC\u70DF\u56F1\u7535\u5382", badge: "\u26A1", theme: "#EA580C", soft: "#7C2D12", sound: "industrial", uxRole: "power" },
    fusion_dome: { arch: "\u53CC\u7403\u50A8\u80FD\u6E05\u6D01\u805A\u53D8\u80FD\u6E90\u7A79\u9876", badge: "\u269B", theme: "#06B6D4", soft: "#164E63", sound: "power", uxRole: "power" },
    water_tower: { arch: "\u7ECF\u5178\u84DD\u767D\u9AD8\u67B6\u91CD\u529B\u6C34\u5854", badge: "\u{1F4A7}", theme: "#0EA5E9", soft: "#0C4A6E", sound: "water", uxRole: "water" },
    water_pump: { arch: "\u73B0\u4EE3\u94F6\u7F50\u6D77\u7EF5\u51C0\u6C34\u5382", badge: "\u{1F4A7}", theme: "#0284C7", soft: "#082F49", sound: "water", uxRole: "water" },
    water_plant: { arch: "\u516D\u7F50\u6D77\u7EF5\u7EFC\u5408\u51C0\u6C34\u4E2D\u5FC3", badge: "\u{1F6B0}", theme: "#0284C7", soft: "#082F49", sound: "water", uxRole: "water" },
    fire_station: { arch: "\u7F8E\u5F0F\u7EA2\u7816\u62F1\u95E8\u6D88\u9632\u5C40", badge: "\u{1F692}", theme: "#DC2626", soft: "#7F1D1D", sound: "service", uxRole: "service" },
    police_station: { arch: "\u73B0\u4EE3\u84DD\u76FE\u8B66\u653F\u7F72", badge: "\u{1F693}", theme: "#2563EB", soft: "#1E3A8A", sound: "service", uxRole: "service" },
    hospital: { arch: "\u767D\u7FFC\u505C\u673A\u576A\u4E09\u7532\u533B\u7597\u4E2D\u5FC3", badge: "\u{1F3E5}", theme: "#F43F5E", soft: "#881337", sound: "service", uxRole: "service" },
    school: { arch: "\u7EA2\u7816\u949F\u697C\u80B2\u624D\u5B66\u9662", badge: "\u{1F3EB}", theme: "#D97706", soft: "#78350F", sound: "service", uxRole: "service" },
    university: { arch: "\u7A79\u9876\u535A\u96C5\u7406\u5DE5\u5B66\u5E9C", badge: "\u{1F393}", theme: "#7C3AED", soft: "#4C1D95", sound: "landmark", uxRole: "service" },
    park: { arch: "\u6A31\u82B1\u9526\u9CA4\u548C\u98CE\u793E\u533A\u516C\u56ED", badge: "\u{1F338}", theme: "#16A34A", soft: "#14532D", sound: "leisure", uxRole: "leisure" },
    plaza: { arch: "\u9B54\u65B9\u827A\u672F\u55B7\u6CC9\u5E02\u6C11\u5E7F\u573A", badge: "\u26F2", theme: "#0D9488", soft: "#134E4A", sound: "leisure", uxRole: "leisure" },
    water_park: { arch: "\u70ED\u5E26\u87BA\u65CB\u6ED1\u9053\u6C34\u4E0A\u4E50\u56ED", badge: "\u{1F3A2}", theme: "#06B6D4", soft: "#155E75", sound: "leisure", uxRole: "leisure" },
    sports_arena: { arch: "\u84DD\u9986\u56FD\u9645\u7F51\u7403\u6C34\u4E0A\u7ADE\u6280\u573A", badge: "\u{1F3BE}", theme: "#2563EB", soft: "#1E3A8A", sound: "leisure", uxRole: "leisure" },
    stadium: { arch: "\u94F6\u5F27\u6D41\u7EBF\u578B\u56FD\u9645\u4F53\u80B2\u4E2D\u5FC3", badge: "\u{1F3DF}", theme: "#E11D48", soft: "#881337", sound: "landmark", uxRole: "leisure" },
    city_hall: {
      arch: "\u65B0\u53E4\u5178\u8BAE\u653F\u5385 \xB7 \u91D1\u9876\u8BAE\u4F1A\u5927\u53A6",
      lvArch: ["\u65B0\u53E4\u5178\u67F1\u5ECA\u5E02\u653F\u5385", "\u53CC\u7FFC\u949F\u697C\u53E4\u5178\u5E02\u653F\u5927\u53A6", "\u938F\u91D1\u7A79\u9876\u56FD\u9645\u8BAE\u653F\u5385"],
      badge: "\u{1F3DB}",
      theme: "#CA8A04",
      soft: "#713F12",
      sound: "landmark",
      uxRole: "landmark"
    },
    aquarium: { arch: "\u6CE2\u6D6A\u73BB\u7483\u7A79\u9876\u79D1\u6280\u6D77\u6D0B\u9986", badge: "\u{1F42C}", theme: "#0284C7", soft: "#0C4A6E", sound: "landmark", uxRole: "landmark" },
    grand_hotel: { arch: "\u938F\u91D1\u5706\u67F1\u73BB\u7483\u5929\u9645\u5927\u9152\u5E97", badge: "\u{1F3E8}", theme: "#D97706", soft: "#78350F", sound: "landmark", uxRole: "landmark" },
    tower: { arch: "\u5929\u9645\u7403\u5F62\u89C2\u5149\u7535\u89C6\u5854", badge: "\u{1F5FC}", theme: "#9333EA", soft: "#581C87", sound: "landmark", uxRole: "landmark" },
    central_park: { arch: "\u7EF4\u591A\u5229\u4E9A\u73BB\u7483\u7A79\u9876\u751F\u6001\u690D\u7269\u56ED", badge: "\u{1F33F}", theme: "#059669", soft: "#064E3B", sound: "landmark", uxRole: "landmark" }
  };
  var TAX_LEVELS = [
    { rate: 5, label: "\u4F4E\u7A0E 5%", happyDelta: 8, demandBonus: 14, mult: 0.72, desc: "\u5438\u5F15\u65B0\u5E02\u6C11\u5FEB\u901F\u5165\u9A7B" },
    { rate: 8, label: "\u6807\u51C6 8%", happyDelta: 0, demandBonus: 0, mult: 1, desc: "\u8D22\u653F\u4E0E\u6C11\u610F\u7A33\u5065\u5747\u8861" },
    { rate: 12, label: "\u9AD8\u7A0E 12%", happyDelta: -10, demandBonus: -16, mult: 1.38, desc: "\u5FEB\u901F\u7B79\u8D44\u4F46\u964D\u4F4E\u6EE1\u610F\u5EA6" }
  ];
  var FACILITIES = [
    // ---- 1. 道路与高速 (3，均支持跨水架桥！) ----
    {
      id: "road",
      cat: "roads",
      name: "\u67CF\u6CB9\u5927\u9053",
      short: "\u67CF\u6CB9\u8DEF",
      cost: 20,
      upkeep: 0,
      tier: 1,
      isRoad: true,
      paintable: true,
      canBridgeWater: true,
      bridgeSurcharge: 35,
      powerUse: 0,
      waterUse: 0,
      color: "#475569",
      accent: "#CBD5E1",
      tag: "\u8054\u901A\u6C34\u7535\xB7\u53EF\u67B6\u6865",
      desc: "\u57CE\u5E02\u52A8\u8109\uFF1A\u8FDE\u63A5\u5EFA\u7B51\u4E0E\u5E02\u653F\u5385\uFF0C\u81EA\u52A8\u751F\u6210\u8DEF\u53E3\u3001\u6591\u9A6C\u7EBF\u3001\u8DE8\u6CB3\u516C\u8DEF\u6865\u4E0E\u94C1\u8DEF\u5E73\u4EA4\u9053\u53E3\u3002"
    },
    {
      id: "avenue",
      cat: "roads",
      name: "\u6797\u836B\u5927\u9053",
      short: "\u6797\u836B\u9053",
      cost: 60,
      upkeep: 2,
      tier: 1,
      isRoad: true,
      paintable: true,
      canBridgeWater: true,
      bridgeSurcharge: 40,
      powerUse: 1,
      waterUse: 1,
      happyBonus: 5,
      scrub: 8,
      radius: 1.8,
      color: "#334155",
      accent: "#34D399",
      tag: "+\u5E78\u798F \u51CF\u566A\u53EF\u67B6\u6865",
      desc: "\u4E2D\u592E\u7EFF\u5316\u5E26\u4E3B\u5E72\u9053\uFF0C\u63D0\u5347\u6CBF\u7EBF\u5E78\u798F\u5EA6\u5E76\u51C0\u5316\u6C61\u67D3\uFF0C\u652F\u6301\u76F4\u7EBF/\u66F2\u7EBF\u94FA\u8BBE\u3001\u94C1\u8DEF\u5E73\u4EA4\u9053\u53E3\u4E0E\u8DE8\u6CB3\u666F\u89C2\u6865\u3002"
    },
    {
      id: "highway",
      cat: "roads",
      name: "\u57CE\u5E02\u9AD8\u901F",
      short: "\u57CE\u5E02\u9AD8\u901F",
      cost: 95,
      upkeep: 3,
      tier: 1,
      isRoad: true,
      isHighway: true,
      paintable: true,
      canBridgeWater: true,
      bridgeSurcharge: 45,
      supportsElevation: true,
      defaultElevation: 0,
      powerUse: 1,
      waterUse: 0,
      color: "#F97316",
      accent: "#FDBA74",
      tag: "\u9AD8\u67B6\u5FEB\u901F\xB7\u8DE8\u6CB3\u901A\u8FBE",
      desc: "\u53CC\u5411\u591A\u8F66\u9053\u5FEB\u901F\u8DEF\uFF1A\u652F\u6301\u9AD8\u67B6\u6865\u4E0E\u8DE8\u6CB3\u5927\u6865\uFF0C\u5927\u5E45\u62C9\u5347 48\xD748 \u5168\u57CE\u8DE8\u533A\u901A\u884C\u6548\u7387\u4E0E\u5546\u5DE5\u7269\u6D41\uFF01"
    },
    // ---- 2. 轨道与公共交通 (5：天际线式地上地铁 + 跨河双向铁路 + 市中心火车站 + 公交枢纽) ----
    {
      id: "bus_stop",
      cat: "transit",
      name: "\u516C\u4EA4\u67A2\u7EBD",
      short: "\u516C\u4EA4\u7AD9",
      cost: 180,
      upkeep: 10,
      tier: 1,
      needsRoad: true,
      powerUse: 6,
      waterUse: 2,
      serviceType: "transit",
      radius: 4,
      happyBonus: 6,
      color: "#0284C7",
      accent: "#38BDF8",
      tag: "4.0\u683CTOD\u589E\u6536",
      desc: "\u9AD8\u6548\u516C\u4EA4\u63A5\u9A73\u7AD9\uFF0C\u663E\u8457\u63D0\u5347\u534A\u5F84 4.0 \u683C\u5185\u5546\u4E1A\u6536\u76CA\u4E0E\u5E02\u6C11\u51FA\u884C\u6EE1\u610F\u5EA6\u3002"
    },
    {
      id: "metro_track",
      cat: "transit",
      name: "\u9AD8\u67B6\u8F7B\u8F68",
      short: "\u9AD8\u67B6\u8F7B\u8F68",
      cost: 75,
      upkeep: 2,
      tier: 1,
      isTrack: true,
      trackType: "metro",
      paintable: true,
      canBridgeWater: true,
      bridgeSurcharge: 35,
      supportsElevation: true,
      defaultElevation: 10,
      powerUse: 1,
      waterUse: 0,
      color: "#06B6D4",
      accent: "#67E8F9",
      tag: "+10m\u9AD8\u67B6 / -10m\u5730\u94C1",
      desc: "\u5929\u9645\u7EBF\u5F0F\u300C\u5730\u4E0A\u5730\u94C1 / \u9AD8\u67B6\u8F7B\u8F68\u300D\uFF1A\u652F\u6301 +10m \u51CC\u7A7A\u8DE8\u8D8A\u9053\u8DEF\u6CB3\u6D41\u30010m \u5730\u9762\u5E73\u4EA4\u9053\u53E3\uFF0C\u4EA6\u53EF\u5207\u6362 -10m \u8F6C\u5165\u5730\u4E0B\u96A7\u9053\uFF01"
    },
    {
      id: "rail_track",
      cat: "transit",
      name: "\u53CC\u5411\u94C1\u8DEF",
      short: "\u53CC\u5411\u94C1\u8DEF",
      cost: 85,
      upkeep: 2,
      tier: 1,
      isTrack: true,
      trackType: "rail",
      paintable: true,
      canBridgeWater: true,
      bridgeSurcharge: 45,
      supportsElevation: true,
      defaultElevation: 0,
      powerUse: 1,
      waterUse: 0,
      color: "#3B82F6",
      accent: "#BFDBFE",
      tag: "\u66F2\u7EBF\u8DE8\u6CB3\xB7\u9AD8\u67B6\u96A7\u9053",
      desc: "\u57CE\u9645\u53CC\u7EBF\u7535\u6C14\u5316\u94C1\u8DEF\uFF1A\u652F\u6301\u76F4\u7EBF\u4E0E\u66F2\u7EBF\u62C9\u7EBF\u3001\u81EA\u52A8\u751F\u6210\u516C\u94C1\u5E73\u4EA4\u9053\u53E3\u4E0E\u62F1\u5F62\u8DE8\u6CB3\u94C1\u8DEF\u5927\u6865\uFF0C\u4EA6\u652F\u6301\u9AD8\u67B6\u4E0E\u4E0B\u7A7F\u96A7\u9053\uFF01"
    },
    {
      id: "metro_station",
      cat: "transit",
      name: "\u8F7B\u8F68\u5730\u94C1\u7AD9",
      short: "\u8F7B\u8F68\u7AD9",
      cost: 420,
      upkeep: 18,
      tier: 2,
      needsRoad: false,
      isTransitStation: "metro",
      powerUse: 10,
      waterUse: 4,
      serviceType: "transit",
      radius: 5.5,
      happyBonus: 9,
      tourism: 28,
      color: "#0EA5E9",
      accent: "#7DD3FC",
      tag: "5.5\u683C\u9AD8\u5BC6\u8F68\u4EA4TOD",
      desc: "\u73B0\u4EE3\u9AD8\u67B6\u8F7B\u8F68\u6362\u4E58\u7AD9\uFF1A\u63A5\u9A73\u5730\u4E0A\u5730\u94C1\u7EBF\u8DEF\uFF0C\u5F3A\u529B\u8986\u76D6 5.5 \u683C\u9AD8\u5BC6\u5546\u5708\u4E0E\u4F4F\u5B85\u533A\u5E76\u663E\u8457\u6CBB\u5835\uFF01"
    },
    {
      id: "rail_hub",
      cat: "transit",
      name: "\u5E02\u4E2D\u5FC3\u706B\u8F66\u7AD9",
      short: "\u4E2D\u5FC3\u8F66\u7AD9",
      cost: 860,
      upkeep: 34,
      tier: 2,
      needsRoad: false,
      isTransitStation: "rail",
      powerUse: 16,
      waterUse: 8,
      serviceType: "transit",
      radius: 7.2,
      globalHappy: 4,
      happyBonus: 12,
      tourism: 95,
      color: "#2563EB",
      accent: "#93C5FD",
      tag: "7.2\u683C\u57CE\u9645\u67A2\u7EBD+$95",
      desc: "\u83F1\u5F62\u73BB\u7483\u7A79\u9876\u8D85\u7EA7\u57CE\u9645\u67A2\u7EBD\u7AD9\uFF1A\u5F15\u51FA\u591A\u6761\u8DE8\u6CB3\u53CC\u5411\u94C1\u8DEF\uFF0C\u6781\u5927\u62C9\u52A8\u5168\u57CE\u5BA2\u6D41\u3001\u5546\u4E1A\u7A0E\u6536\u4E0E\u6587\u65C5\u521B\u6536\uFF01"
    },
    // ---- 2. 城市分区 (4，均支持自动升级 Lv.1 -> Lv.2 -> Lv.3) ----
    {
      id: "residential",
      cat: "zones",
      name: "\u4F4F\u5B85\u533A",
      short: "\u4F4F\u5B85\u533A",
      cost: 100,
      upkeep: 0,
      tier: 1,
      zone: "R",
      needsRoad: true,
      powerUse: 5,
      waterUse: 5,
      popCap: [30, 76, 160],
      taxBase: [18, 46, 98],
      color: "#10B981",
      accent: "#A7F3D0",
      tag: "\u81EA\u52A8\u5347\u7EA7\xB7\u4EBA\u53E3",
      desc: "\u5E02\u6C11\u5BB6\u56ED\uFF1A\u901A\u6C34\u7535\u8DEF\u540E\u81EA\u52A8\u4ECE\u6E29\u99A8\u6D0B\u623F\u5347\u7EA7\u4E3A\u82B1\u56ED\u516C\u5BD3\u4E0E\u5929\u9645\u4F4F\u5B85\u697C\u3002"
    },
    {
      id: "villa",
      cat: "zones",
      name: "\u6CF3\u6C60\u522B\u5885",
      short: "\u6CF3\u6C60\u522B\u5885",
      cost: 160,
      upkeep: 0,
      tier: 1,
      zone: "R",
      needsRoad: true,
      powerUse: 6,
      waterUse: 6,
      popCap: [42, 86, 150],
      taxBase: [30, 68, 134],
      happyBonus: 4,
      radius: 1.8,
      color: "#0D9488",
      accent: "#99F6E4",
      tag: "\u9AD8\u7AEF\u8C6A\u5B85\xB7+\u5E78\u798F",
      desc: "\u5730\u4E2D\u6D77\u82B1\u56ED\u6CF3\u6C60\u522B\u5885\uFF1A\u9AD8\u7A0E\u6536\u4F4E\u5BC6\u54C1\u8D28\u5C45\u4F4F\u533A\uFF0C\u81EA\u5E26 +4 \u5468\u8FB9\u5B9C\u5C45\u5149\u73AF\uFF0C\u4E34\u6C34\u5EFA\u9020\u989D\u5916\u4EAB\u6EE8\u6C34\u6EA2\u4EF7\uFF01"
    },
    {
      id: "commercial",
      cat: "zones",
      name: "\u5546\u4E1A\u8857",
      short: "\u5546\u4E1A\u8857",
      cost: 130,
      upkeep: 0,
      tier: 1,
      zone: "C",
      needsRoad: true,
      powerUse: 7,
      waterUse: 5,
      jobsCap: [18, 48, 108],
      taxBase: [28, 72, 152],
      color: "#3B82F6",
      accent: "#93C5FD",
      tag: "\u9AD8\u989D\u7A0E\u6536\xB7\u5C31\u4E1A",
      desc: "\u7E41\u534E\u5546\u5708\uFF1A\u63D0\u4F9B\u5927\u91CF\u670D\u52A1\u4E1A\u5C97\u4F4D\u4E0E\u9AD8\u989D\u5546\u4E1A\u7A0E\u6536\uFF0C\u7D27\u90BB\u516C\u4EA4\u4E0E\u5E7F\u573A\u66F4\u4F73\u3002"
    },
    {
      id: "industrial",
      cat: "zones",
      name: "\u4EA7\u4E1A\u56ED",
      short: "\u4EA7\u4E1A\u56ED",
      cost: 140,
      upkeep: 0,
      tier: 1,
      zone: "I",
      needsRoad: true,
      powerUse: 9,
      waterUse: 7,
      jobsCap: [24, 60, 125],
      taxBase: [34, 82, 165],
      pollution: 16,
      radius: 2.6,
      color: "#F59E0B",
      accent: "#FDE68A",
      tag: "\u5F3A\u529B\u4EA7\u7A0E\xB7\u53EF\u8F6C\u79D1\u521B",
      desc: "\u5DE5\u4E1A\u4E0E\u667A\u9020\u57FA\u5730\uFF1A\u4EA7\u7A0E\u5F3A\u52B2\u4F46\u6709\u8F7B\u5EA6\u6C61\u67D3\uFF1B\u6709\u7406\u5DE5\u5B66\u9662\u8986\u76D6\u540E\u81EA\u52A8\u8715\u53D8\u4E3A\u6E05\u6D01\u79D1\u521B\u56ED\u3002"
    },
    // ---- 3. 水电能源 (8：电力 5 + 供水 3) ----
    {
      id: "wind_turbine",
      cat: "utilities",
      name: "\u98CE\u529B\u7535\u7AD9",
      short: "\u98CE\u529B\u7535",
      cost: 220,
      upkeep: 10,
      tier: 1,
      powerGen: 48,
      powerUse: 0,
      waterUse: 0,
      color: "#E2E8F0",
      accent: "#38BDF8",
      tag: "+48\u26A1 \u6D01\u51C0",
      desc: "\u7EFF\u8272\u98CE\u8F66\u673A\u7EC4\uFF0C\u6D01\u51C0\u96F6\u6392\u653E\uFF0C\u9002\u5408\u65E9\u671F\u8D77\u6B65\u6216\u96F6\u6563\u4F9B\u7535\u8865\u9F50\u3002"
    },
    {
      id: "substation",
      cat: "utilities",
      name: "\u9AD8\u538B\u53D8\u7535\u7AD9",
      short: "\u53D8\u7535\u7AD9",
      cost: 280,
      upkeep: 12,
      tier: 1,
      powerGen: 75,
      powerUse: 0,
      waterUse: 0,
      powerBoost: true,
      radius: 3.8,
      happyBonus: 2,
      color: "#F59E0B",
      accent: "#FDE68A",
      tag: "+75\u26A1 \u5546\u5708\u589E\u6548",
      desc: "\u94A2\u67B6\u9AD8\u538B\u8F93\u7535\u67A2\u7EBD\uFF1A\u96F6\u6C61\u67D3\u7A33\u5B9A\u4F9B\u7535\uFF0C\u5E76\u4EE4\u534A\u5F84 3.8 \u683C\u5185\u5546\u4E1A\u4E0E\u4EA7\u4E1A\u4F9B\u7535\u6548\u7387\u63D0\u5347\u3001\u7A0E\u6536 +10%\uFF01"
    },
    {
      id: "power_plant",
      cat: "utilities",
      name: "\u706B\u529B\u7535\u5382",
      short: "\u706B\u7535\u5382",
      cost: 360,
      upkeep: 24,
      tier: 1,
      powerGen: 175,
      powerUse: 0,
      waterUse: 8,
      pollution: 28,
      radius: 3,
      color: "#EA580C",
      accent: "#FB923C",
      tag: "+175\u26A1 \u9AD8\u4EA7",
      desc: "\u8D85\u9AD8\u6027\u4EF7\u6BD4\u5DE8\u91CF\u53D1\u7535\u5382\uFF0C\u4F1A\u4EA7\u751F\u70DF\u5C18\u6C61\u67D3\uFF0C\u8BF7\u8FDC\u79BB\u4F4F\u5B85\u533A\u5E03\u5C40\u3002"
    },
    {
      id: "solar_plant",
      cat: "utilities",
      name: "\u5149\u4F0F\u7535\u7AD9",
      short: "\u5149\u4F0F\u7535",
      cost: 460,
      upkeep: 18,
      tier: 2,
      powerGen: 105,
      powerUse: 0,
      waterUse: 2,
      color: "#1D4ED8",
      accent: "#FBBF24",
      tag: "+105\u26A1 \u6D01\u51C0",
      desc: "\u9AD8\u6548\u592A\u9633\u80FD\u5149\u4F0F\u77E9\u9635\uFF0C\u5927\u529F\u7387\u6D01\u51C0\u4F9B\u7535\uFF0C\u662F\u73B0\u4EE3\u90FD\u5E02\u4E3B\u529B\u7535\u6E90\u3002"
    },
    {
      id: "fusion_dome",
      cat: "utilities",
      name: "\u805A\u53D8\u7A79\u9876",
      short: "\u805A\u53D8\u7A79\u9876",
      cost: 880,
      upkeep: 34,
      tier: 3,
      powerGen: 320,
      powerUse: 0,
      waterUse: 6,
      globalHappy: 3,
      color: "#06B6D4",
      accent: "#A5F3FC",
      tag: "+320\u26A1 \u7EC8\u6781\u96F6\u78B3",
      desc: "\u672A\u6765\u6E05\u6D01\u805A\u53D8\u80FD\u6E90\u7A79\u9876\uFF1A\u914D\u53CC\u7403\u50A8\u80FD\u7F50\uFF0C\u96F6\u6C61\u67D3\u8F93\u51FA 320 MW \u6F8E\u6E43\u7EFF\u7535\u5E76\u63D0\u5347\u5168\u57CE\u5E78\u798F\u5EA6\uFF01"
    },
    {
      id: "water_tower",
      cat: "utilities",
      name: "\u57CE\u5E02\u6C34\u5854",
      short: "\u6C34\u5854",
      cost: 190,
      upkeep: 8,
      tier: 1,
      waterGen: 64,
      powerUse: 4,
      waterUse: 0,
      color: "#0EA5E9",
      accent: "#BAE6FD",
      tag: "+64\u{1F4A7} \u901A\u7528",
      desc: "\u7ECF\u5178\u9AD8\u67B6\u84C4\u6C34\u5854\uFF0C\u4E3A\u5168\u57CE\u63D0\u4F9B\u7A33\u5B9A\u6E05\u6D01\u7684\u65E5\u5E38\u81EA\u6765\u6C34\u4F9B\u5E94\u3002"
    },
    {
      id: "water_pump",
      cat: "utilities",
      name: "\u6EE8\u6C34\u6CF5\u7AD9",
      short: "\u6C34\u6CF5\u7AD9",
      cost: 420,
      upkeep: 16,
      tier: 1,
      waterGen: 145,
      waterfrontBonusGen: 45,
      powerUse: 10,
      waterUse: 0,
      color: "#0284C7",
      accent: "#7DD3FC",
      tag: "+145\u{1F4A7} \u4E34\u6C34+",
      desc: "\u5927\u578B\u73B0\u4EE3\u5316\u51C0\u6C34\u6CF5\u7AD9\uFF1B\u7D27\u90BB\u6CB3\u9053\u6216\u6D77\u5CB8\u5EFA\u9020\u65F6\u989D\u5916\u589E\u4EA7 +45 kL\uFF01"
    },
    {
      id: "water_plant",
      cat: "utilities",
      name: "\u51C0\u6C34\u4E2D\u5FC3",
      short: "\u51C0\u6C34\u4E2D\u5FC3",
      cost: 720,
      upkeep: 26,
      tier: 2,
      waterGen: 260,
      waterfrontBonusGen: 60,
      powerUse: 16,
      waterUse: 0,
      scrub: 16,
      radius: 3.2,
      color: "#0284C7",
      accent: "#7DD3FC",
      tag: "+260\u{1F4A7} \u51C0\u6C34\u5438\u6C61",
      desc: "\u516D\u7F50\u7EFC\u5408\u6C34\u52A1\u4E0E\u6C61\u6C34\u51C0\u5316\u4E2D\u5FC3\uFF1A\u5DE8\u91CF\u4F9B\u6C34\u4E14\u4E34\u6C34\u518D\u589E +60 kL\uFF0C\u540C\u65F6\u5F3A\u529B\u51C0\u5316 3.2 \u683C\u6C61\u67D3\uFF01"
    },
    // ---- 4. 公共服务 (5) ----
    {
      id: "fire_station",
      cat: "services",
      name: "\u6D88\u9632\u5C40",
      short: "\u6D88\u9632\u5C40",
      cost: 320,
      upkeep: 16,
      tier: 1,
      needsRoad: true,
      powerUse: 8,
      waterUse: 8,
      serviceType: "fire",
      radius: 4.2,
      happyBonus: 7,
      color: "#DC2626",
      accent: "#FCA5A5",
      tag: "\u6D88\u9632 4.2\u683C",
      desc: "\u6251\u706D\u706B\u707E\u9690\u60A3\u3001\u5B88\u62A4\u5C45\u6C11\u4E0E\u5DE5\u5382\u5B89\u5168\uFF0C\u63D0\u5347\u8303\u56F4\u5185\u5730\u4EF7\u4E0E\u5E78\u798F\u5EA6\u3002"
    },
    {
      id: "police_station",
      cat: "services",
      name: "\u8B66\u5BDF\u5C40",
      short: "\u8B66\u5BDF\u5C40",
      cost: 350,
      upkeep: 18,
      tier: 1,
      needsRoad: true,
      powerUse: 8,
      waterUse: 6,
      serviceType: "police",
      radius: 4.2,
      happyBonus: 9,
      color: "#2563EB",
      accent: "#93C5FD",
      tag: "\u6CBB\u5B89 4.2\u683C",
      desc: "\u7EF4\u62A4\u6CBB\u5B89\u3001\u964D\u4F4E\u72AF\u7F6A\u7387\uFF0C\u662F\u5546\u4E1A\u8857\u4E0E\u4F4F\u5B85\u533A\u8FC8\u5411 Lv.3 \u7684\u5173\u952E\u652F\u6491\u3002"
    },
    {
      id: "school",
      cat: "services",
      name: "\u80B2\u624D\u5B66\u6821",
      short: "\u5B66\u6821",
      cost: 340,
      upkeep: 16,
      tier: 1,
      needsRoad: true,
      powerUse: 8,
      waterUse: 6,
      serviceType: "edu",
      radius: 4.2,
      happyBonus: 10,
      color: "#D97706",
      accent: "#FDE68A",
      tag: "\u6559\u80B2 4.2\u683C",
      desc: "\u4F18\u8D28\u5B66\u533A\u5B66\u6821\uFF0C\u63D0\u5347\u5468\u8FB9\u5730\u4EF7\u3001\u4FC3\u8FDB\u9AD8\u7D20\u8D28\u5E02\u6C11\u5B89\u5BB6\u5E76\u63D0\u9AD8\u5546\u4E1A\u6548\u7387\u3002"
    },
    {
      id: "hospital",
      cat: "services",
      name: "\u4E2D\u5FC3\u533B\u9662",
      short: "\u5927\u533B\u9662",
      cost: 560,
      upkeep: 28,
      tier: 2,
      needsRoad: true,
      powerUse: 14,
      waterUse: 14,
      serviceType: "health",
      radius: 4.6,
      happyBonus: 13,
      color: "#F43F5E",
      accent: "#FECDD3",
      tag: "\u533B\u7597 4.6\u683C",
      desc: "\u914D\u5907\u697C\u9876\u505C\u673A\u576A\u7684\u4E09\u7532\u533B\u9662\uFF0C\u6781\u5927\u63D0\u9AD8\u5E02\u6C11\u5065\u5EB7\u5EA6\u4E0E\u4EBA\u53E3\u6210\u957F\u4E0A\u9650\u3002"
    },
    {
      id: "university",
      cat: "services",
      name: "\u7406\u5DE5\u5B66\u9662",
      short: "\u5927\u5B66",
      cost: 820,
      upkeep: 36,
      tier: 3,
      needsRoad: true,
      powerUse: 18,
      waterUse: 14,
      serviceType: "edu",
      isUniversity: true,
      radius: 5.5,
      globalHappy: 6,
      happyBonus: 12,
      color: "#7C3AED",
      accent: "#DDD6FE",
      tag: "\u5168\u57CE\u79D1\u521B",
      desc: "\u9876\u5C16\u5B66\u5E9C\uFF1A\u8D4B\u4E88\u5168\u57CE\u6559\u80B2\u4E0E\u7A0E\u6536\u52A0\u6210\uFF0C\u5E76\u8BA9\u4EA7\u4E1A\u56ED\u8F6C\u578B\u4E3A\u4F4E\u6C61\u67D3\u79D1\u521B\u56ED\uFF01"
    },
    // ---- 5. 生态与文娱 (5) ----
    {
      id: "park",
      cat: "leisure",
      name: "\u8857\u5FC3\u516C\u56ED",
      short: "\u516C\u56ED",
      cost: 120,
      upkeep: 4,
      tier: 1,
      powerUse: 2,
      waterUse: 3,
      serviceType: "park",
      radius: 2.8,
      happyBonus: 11,
      scrub: 18,
      color: "#16A34A",
      accent: "#86EFAC",
      tag: "+11\u263A \u5F3A\u529B\u5438\u6C61",
      desc: "\u7EFF\u6811\u6210\u836B\u7684\u793E\u533A\u516C\u56ED\uFF0C\u5927\u5E45\u51C0\u5316\u5DE5\u4E1A\u6C61\u67D3\u5E76\u8BA9\u5468\u8FB9\u4F4F\u5B85\u66F4\u5FEB\u5347\u7EA7\u3002"
    },
    {
      id: "plaza",
      cat: "leisure",
      name: "\u5E02\u6C11\u5E7F\u573A",
      short: "\u5E7F\u573A",
      cost: 280,
      upkeep: 10,
      tier: 1,
      needsRoad: true,
      powerUse: 6,
      waterUse: 6,
      serviceType: "park",
      radius: 3.6,
      happyBonus: 14,
      scrub: 12,
      tourism: 26,
      color: "#0D9488",
      accent: "#99F6E4",
      tag: "+14\u263A \u55B7\u6CC9\u5546\u5708",
      desc: "\u9B54\u65B9\u827A\u672F\u55B7\u6CC9\u5E02\u6C11\u5E7F\u573A\uFF0C\u5438\u5F15\u5E02\u6C11\u4E0E\u6E38\u5BA2\u6D88\u8D39\uFF0C\u652F\u6301\u4E3E\u529E\u5E02\u6C11\u76DB\u4F1A\u5E76\u663E\u8457\u62C9\u5347\u5730\u4EF7\uFF01"
    },
    {
      id: "water_park",
      cat: "leisure",
      name: "\u6C34\u4E0A\u4E50\u56ED",
      short: "\u6C34\u4E0A\u4E50\u56ED",
      cost: 480,
      upkeep: 18,
      tier: 2,
      needsRoad: true,
      powerUse: 10,
      waterUse: 14,
      serviceType: "park",
      radius: 4,
      happyBonus: 16,
      scrub: 10,
      tourism: 62,
      color: "#06B6D4",
      accent: "#67E8F9",
      tag: "+16\u263A \u87BA\u65CB\u6ED1\u9053",
      desc: "\u70ED\u5E26\u87BA\u65CB\u6ED1\u9053\u6C34\u4E0A\u4E50\u56ED\uFF1A\u6DF1\u53D7\u4EB2\u5B50\u6E38\u5BA2\u9752\u7750\uFF0C\u4E34\u6C34\u5EFA\u9020\u4EAB\u989D\u5916\u89C2\u5149\u52A0\u6210\u5E76\u652F\u6301\u4E3E\u529E\u590F\u65E5\u76DB\u4F1A\uFF01"
    },
    {
      id: "sports_arena",
      cat: "leisure",
      name: "\u84DD\u9986\u7ADE\u6280\u573A",
      short: "\u7ADE\u6280\u573A",
      cost: 520,
      upkeep: 20,
      tier: 2,
      needsRoad: true,
      powerUse: 12,
      waterUse: 8,
      serviceType: "park",
      radius: 4.2,
      happyBonus: 13,
      tourism: 68,
      color: "#2563EB",
      accent: "#93C5FD",
      tag: "+13\u263A \u84DD\u9986\u8D5B\u4E8B",
      desc: "\u73B0\u4EE3\u5F27\u5F62\u84DD\u9986\u7ADE\u6280\u573A\uFF1A\u627F\u63A5\u7F51\u7403\u4E0E\u6C34\u4E0A\u516C\u5F00\u8D5B\uFF0C\u8F90\u5C04 4.2 \u683C\u63D0\u5347\u6D3B\u529B\u5E76\u53EF\u4E3E\u529E\u57CE\u5E02\u76DB\u4F1A\uFF01"
    },
    {
      id: "stadium",
      cat: "leisure",
      name: "\u4F53\u80B2\u4E2D\u5FC3",
      short: "\u4F53\u80B2\u9986",
      cost: 960,
      upkeep: 40,
      tier: 3,
      needsRoad: true,
      powerUse: 22,
      waterUse: 16,
      serviceType: "park",
      radius: 5,
      globalHappy: 8,
      happyBonus: 14,
      tourism: 115,
      color: "#E11D48",
      accent: "#FDA4AF",
      tag: "\u5168\u57CE+8\u263A \u8D5B\u4E8B\u521B\u6536",
      desc: "\u73B0\u4EE3\u5316\u7EFC\u5408\u4F53\u80B2\u573A\uFF0C\u627F\u63A5\u5927\u578B\u8D5B\u4E8B\u4E0E\u6F14\u5531\u4F1A\uFF0C\u5E26\u6765\u53EF\u89C2\u6587\u65C5\u6536\u5165\uFF01"
    },
    // ---- 6. 城市地标 (5：含开局市政厅 + 4 座可建地标奇观) ----
    {
      id: "city_hall",
      cat: "landmarks",
      name: "\u5E02\u653F\u5385",
      short: "\u5E02\u653F\u5385",
      cost: 600,
      upkeep: 0,
      tier: 1,
      unique: true,
      indestructible: true,
      powerGen: 24,
      waterGen: 24,
      powerUse: 0,
      waterUse: 0,
      globalHappy: 5,
      radius: 3.5,
      happyBonus: 8,
      color: "#CA8A04",
      accent: "#FEF08A",
      tag: "\u57CE\u5E02\u6838\u5FC3\xB7\u53EF\u5347\u7EA7",
      desc: "\u4F60\u7684\u5E02\u957F\u529E\u516C\u4E2D\u67A2\uFF1A\u81EA\u5E26\u5E94\u6025\u6C34\u7535\u4E0E\u6BCF\u65E5\u8D22\u653F\u62E8\u6B3E\uFF0C\u5347\u7EA7\u53EF\u63D0\u9AD8\u5E02\u653F\u62E8\u6B3E\uFF01"
    },
    {
      id: "aquarium",
      cat: "landmarks",
      name: "\u79D1\u6280\u6D77\u6D0B\u9986",
      short: "\u6D77\u6D0B\u9986",
      cost: 680,
      upkeep: 22,
      tier: 1,
      needsRoad: true,
      powerUse: 12,
      waterUse: 12,
      serviceType: "edu",
      radius: 4.4,
      happyBonus: 12,
      globalHappy: 5,
      tourism: 85,
      color: "#0284C7",
      accent: "#BAE6FD",
      tag: "\u5730\u6807\xB7\u5168\u57CE+5\u263A",
      desc: "\u6CE2\u6D6A\u73BB\u7483\u7A79\u9876\u79D1\u6280\u6D77\u6D0B\u9986\uFF1A\u517C\u5177\u79D1\u666E\u6559\u80B2\u4E0E\u6EE8\u6D77\u89C2\u5149\u9B45\u529B\uFF0C\u7D27\u90BB\u6C34\u57DF\u5EFA\u9020\u6587\u65C5\u6536\u76CA +18%\uFF01"
    },
    {
      id: "grand_hotel",
      cat: "landmarks",
      name: "\u5929\u9645\u5927\u9152\u5E97",
      short: "\u5929\u9645\u9152\u5E97",
      cost: 1180,
      upkeep: 32,
      tier: 2,
      needsRoad: true,
      powerUse: 18,
      waterUse: 14,
      radius: 4.5,
      happyBonus: 12,
      globalHappy: 7,
      tourism: 155,
      color: "#D97706",
      accent: "#FDE68A",
      tag: "\u5730\u6807\xB7\u6587\u65C5+$155",
      desc: "\u938F\u91D1\u5706\u67F1\u73BB\u7483\u8D85\u7EA7\u8C6A\u534E\u5730\u6807\u9152\u5E97\uFF0C\u5927\u5E45\u62C9\u5347\u5168\u57CE\u6587\u65C5\u6536\u5165\u4E0E\u6838\u5FC3\u5546\u5708\u5730\u4EF7\uFF01"
    },
    {
      id: "central_park",
      cat: "landmarks",
      name: "\u751F\u6001\u690D\u7269\u56ED",
      short: "\u690D\u7269\u56ED",
      cost: 1350,
      upkeep: 34,
      tier: 3,
      unique: true,
      needsRoad: true,
      powerUse: 14,
      waterUse: 18,
      serviceType: "park",
      globalHappy: 10,
      globalScrub: 12,
      radius: 5.2,
      happyBonus: 18,
      scrub: 36,
      tourism: 155,
      color: "#059669",
      accent: "#A7F3D0",
      tag: "\u73BB\u7483\u7A79\u9876\xB7\u5168\u57CE\u51C0\u7EFF",
      desc: "\u73BB\u7483\u751F\u6001\u6E29\u5BA4\u5730\u6807\uFF0C\u5F3A\u529B\u51C0\u5316\u5168\u57CE\u7A7A\u6C14\u6C61\u67D3\u5E76\u5927\u5E45\u63D0\u5347\u5E02\u6C11\u5E78\u798F\u611F\u3002"
    },
    {
      id: "tower",
      cat: "landmarks",
      name: "\u89C2\u5149\u7535\u89C6\u5854",
      short: "\u89C2\u5149\u5854",
      cost: 1600,
      upkeep: 45,
      tier: 3,
      unique: true,
      needsRoad: true,
      powerUse: 24,
      waterUse: 10,
      globalHappy: 11,
      radius: 5.5,
      happyBonus: 16,
      tourism: 230,
      color: "#9333EA",
      accent: "#F5D0FE",
      tag: "\u5730\u6807\xB7\u5168\u57CE+11\u263A",
      desc: "\u9AD8\u8038\u5165\u4E91\u7684\u5929\u9645\u7403\u5F62\u89C2\u5149\u5854\uFF0C\u6781\u5927\u63D0\u5347\u57CE\u5E02\u58F0\u671B\u4E0E\u6BCF\u65E5\u89C2\u5149\u65C5\u6E38\u8425\u6536\u3002"
    }
  ];
  var FACILITY_MAP = Object.fromEntries(FACILITIES.map((f) => [f.id, f]));
  var MAYOR_TIERS = [
    {
      tier: 1,
      title: "\u521D\u521B\u5C0F\u9547",
      en: "HAMLET",
      popReq: 0,
      happyReq: 0,
      grant: 0,
      badgeColor: "#38BDF8",
      reqText: "\u8D77\u6B65\u9636\u6BB5\uFF1A\u94FA\u8DEF\u3001\u901A\u6C34\u7535\u3001\u5EFA\u5BB6\u56ED",
      unlockText: "\u67CF\u6CB9/\u6797\u836B\u9053\u30014\u7C7B\u5206\u533A(\u542B\u6CF3\u6C60\u522B\u5885)\u3001\u98CE\u7535/\u53D8\u7535\u7AD9/\u706B\u7535\u3001\u6C34\u5854/\u6CF5\u7AD9\u3001\u6D88\u8B66\u6821\u3001\u516C\u56ED/\u5E7F\u573A\u3001\u79D1\u6280\u6D77\u6D0B\u9986"
    },
    {
      tier: 2,
      title: "\u6D3B\u529B\u9547\u533A",
      en: "TOWN",
      popReq: 80,
      happyReq: 62,
      facilityReq: ["fire_station"],
      grant: 1500,
      badgeColor: "#34D399",
      reqText: "\u4EBA\u53E3 \u2265 80 \xB7 \u5E78\u798F \u2265 62% \xB7 \u5EFA\u6709\u6D88\u9632\u5C40",
      unlockText: "\u516C\u4EA4\u67A2\u7EBD\u3001\u5149\u4F0F\u7535\u7AD9\u3001\u51C0\u6C34\u4E2D\u5FC3\u3001\u4E2D\u5FC3\u533B\u9662\u3001\u6C34\u4E0A\u4E50\u56ED\u3001\u84DD\u9986\u7ADE\u6280\u573A\u3001\u5929\u9645\u5927\u9152\u5E97"
    },
    {
      tier: 3,
      title: "\u7E41\u534E\u90FD\u5E02",
      en: "CITY",
      popReq: 240,
      happyReq: 68,
      facilityReq: ["police_station", "school"],
      grant: 3e3,
      badgeColor: "#FBBF24",
      reqText: "\u4EBA\u53E3 \u2265 240 \xB7 \u5E78\u798F \u2265 68% \xB7 \u5EFA\u6709\u8B66\u5BDF\u5C40\u4E0E\u5B66\u6821",
      unlockText: "\u805A\u53D8\u7A79\u9876\u3001\u7406\u5DE5\u5B66\u9662\u3001\u4F53\u80B2\u4E2D\u5FC3\u3001\u751F\u6001\u690D\u7269\u56ED\u3001\u89C2\u5149\u7535\u89C6\u5854\uFF08\u5168 30 \u7C7B\u5EFA\u7B51\u5168\u89E3\u9501\uFF01\uFF09"
    },
    {
      tier: 4,
      title: "\u73B0\u4EE3\u90FD\u4F1A",
      en: "METROPOLIS",
      popReq: 580,
      happyReq: 76,
      facilityReq: ["hospital", "university"],
      grant: 5500,
      badgeColor: "#C084FC",
      reqText: "\u4EBA\u53E3 \u2265 580 \xB7 \u5E78\u798F \u2265 76% \xB7 \u5EFA\u6709\u4E2D\u5FC3\u533B\u9662\u4E0E\u7406\u5DE5\u5B66\u9662",
      unlockText: "\u89E3\u9501\u5916\u73AF\u6D77\u89D2\u4F20\u5947\u9886\u571F\u6269\u5EFA\uFF0C\u4EAB\u9AD8\u9636\u5E02\u653F\u62E8\u6B3E\u4E0E\u73B0\u4EE3\u5927\u90FD\u4F1A\u8363\u8854\uFF01"
    },
    {
      tier: 5,
      title: "\u56FD\u9645\u540D\u57CE",
      en: "MEGAPOLIS",
      popReq: 1050,
      happyReq: 82,
      anyFacilityReq: ["tower", "central_park", "grand_hotel"],
      grant: 1e4,
      badgeColor: "#F43F5E",
      reqText: "\u4EBA\u53E3 \u2265 1050 \xB7 \u5E78\u798F \u2265 82% \xB7 \u5EFA\u6210\u81F3\u5C11 1 \u5EA7\u9AD8\u9636\u5730\u6807",
      unlockText: "\u8363\u81BA\u300C\u4F20\u5947\u5E02\u957F\u300D\u91D1\u52CB\u7AE0\uFF0C\u5F00\u542F\u65E0\u5C3D\u7406\u60F3\u5927\u90FD\u4F1A\u5EFA\u8BBE\uFF01"
    }
  ];
  var MAYOR_QUESTS = [
    {
      id: "first_homes",
      title: "\u5B89\u5C45\u4E50\u4E1A",
      desc: "\u94FA\u8BBE\u9053\u8DEF\u5E76\u5EFA\u6210\u81F3\u5C11 3 \u5904\u4F4F\u5B85\u6216\u6CF3\u6C60\u522B\u5885",
      reward: 450,
      check: (s) => (s.counts.residential || 0) + (s.counts.villa || 0) >= 3 && s.roadCount >= 4,
      progress: (s) => `${Math.min(3, (s.counts.residential || 0) + (s.counts.villa || 0))}/3 \u4F4F\u5B85`
    },
    {
      id: "power_water",
      title: "\u6C34\u7535\u65E0\u5FE7",
      desc: "\u5EFA\u9020\u6C34\u7535\u8BBE\u65BD\u5E76\u4FDD\u969C\u5168\u57CE\u7535\u529B\u4E0E\u4F9B\u6C34\u5145\u8DB3",
      reward: 500,
      check: (s) => s.powerFacilities >= 1 && s.waterFacilities >= 1 && s.powerSupply >= s.powerDemand && s.waterSupply >= s.waterDemand,
      progress: (s) => `\u7535${s.powerFacilities >= 1 && s.powerSupply >= s.powerDemand ? "\u2713" : `${s.powerSupply}/${s.powerDemand}`} \u6C34${s.waterFacilities >= 1 && s.waterSupply >= s.waterDemand ? "\u2713" : `${s.waterSupply}/${s.waterDemand}`}`
    },
    {
      id: "work_shop",
      title: "\u5546\u5DE5\u5E76\u4E3E",
      desc: "\u5EFA\u6210 2 \u5904\u5546\u4E1A\u8857\u4E0E 2 \u5904\u4EA7\u4E1A\u56ED",
      reward: 650,
      check: (s) => s.counts.commercial >= 2 && s.counts.industrial >= 2,
      progress: (s) => `\u5546${Math.min(2, s.counts.commercial)}/2 \u4EA7${Math.min(2, s.counts.industrial)}/2`
    },
    {
      id: "green_safe",
      title: "\u5B9C\u5C45\u9632\u7EBF",
      desc: "\u5EFA\u9020 1 \u5EA7\u6D88\u9632\u5C40\u4E0E 2 \u5904\u516C\u56ED/\u5E7F\u573A/\u6587\u5A31\u573A\u9986",
      reward: 800,
      check: (s) => s.counts.fire_station >= 1 && (s.counts.park || 0) + (s.counts.plaza || 0) + (s.counts.water_park || 0) + (s.counts.sports_arena || 0) >= 2,
      progress: (s) => `\u6D88\u9632${Math.min(1, s.counts.fire_station)}/1 \u6587\u5A31${Math.min(2, (s.counts.park || 0) + (s.counts.plaza || 0) + (s.counts.water_park || 0) + (s.counts.sports_arena || 0))}/2`
    },
    {
      id: "expand_land",
      title: "\u5F00\u7586\u62D3\u571F",
      desc: "\u5B8C\u6210\u81F3\u5C11 1 \u6B21\u57CE\u5E02\u9886\u571F\u6269\u5EFA\uFF08\u89E3\u9501 8\xD78 \u65B0\u533A\uFF09",
      reward: 600,
      check: (s) => (s.expandedSectors || 0) >= 1,
      progress: (s) => `${Math.min(1, s.expandedSectors || 0)}/1 \u65B0\u533A`
    },
    {
      id: "transit_hub",
      title: "\u8F68\u4EA4\u5927\u90FD\u4F1A",
      desc: "\u5EFA\u6210\u5E02\u4E2D\u5FC3\u706B\u8F66\u7AD9\u6216\u8F7B\u8F68\u7AD9\uFF0C\u5E76\u94FA\u8BBE \u22656 \u683C\u8F68\u9053",
      reward: 1200,
      check: (s) => (s.counts.rail_hub || 0) + (s.counts.metro_station || 0) >= 1 && (s.railTiles || 0) + (s.metroTiles || 0) >= 6,
      progress: (s) => `\u67A2\u7EBD${Math.min(1, (s.counts.rail_hub || 0) + (s.counts.metro_station || 0))}/1 \xB7 \u8F68\u9053${Math.min(6, (s.railTiles || 0) + (s.metroTiles || 0))}/6`
    },
    {
      id: "upgrade_skyline",
      title: "\u62D4\u5730\u800C\u8D77",
      desc: "\u81F3\u5C11 4 \u5904\u5206\u533A\u81EA\u7136\u5347\u7EA7\u81F3 Lv.2 \u6216\u4EE5\u4E0A",
      reward: 1100,
      check: (s) => s.lv2PlusZones >= 4,
      progress: (s) => `${Math.min(4, s.lv2PlusZones)}/4 \u9AD8\u9636\u533A`
    },
    {
      id: "civic_trio",
      title: "\u6C11\u751F\u9F50\u5168",
      desc: "\u540C\u65F6\u62E5\u6709\u8B66\u5BDF\u5C40\u3001\u5B66\u6821\u4E0E\u4E2D\u5FC3\u533B\u9662",
      reward: 1600,
      check: (s) => s.counts.police_station >= 1 && s.counts.school >= 1 && s.counts.hospital >= 1,
      progress: (s) => `${[s.counts.police_station, s.counts.school, s.counts.hospital].filter((n) => n > 0).length}/3 \u8BBE\u65BD`
    },
    {
      id: "tech_city",
      title: "\u79D1\u6559\u5174\u57CE",
      desc: "\u5EFA\u6709\u7406\u5DE5\u5B66\u9662\u4E14\u5E02\u6C11\u5E78\u798F\u5EA6\u8FBE\u5230 80%",
      reward: 2200,
      check: (s) => s.counts.university >= 1 && s.happiness >= 80,
      progress: (s) => `\u5927\u5B66${s.counts.university ? "\u2713" : "\u2717"} \xB7 \u5E78\u798F${Math.round(s.happiness)}%`
    },
    {
      id: "grand_landmark",
      title: "\u5730\u6807\u8363\u8000",
      desc: "\u5EFA\u6210\u6D77\u6D0B\u9986\u3001\u5929\u9645\u9152\u5E97\u3001\u89C2\u5149\u5854\u6216\u751F\u6001\u690D\u7269\u56ED",
      reward: 3500,
      check: (s) => (s.counts.tower || 0) + (s.counts.central_park || 0) + (s.counts.aquarium || 0) + (s.counts.grand_hotel || 0) >= 1,
      progress: (s) => `${(s.counts.tower || 0) + (s.counts.central_park || 0) + (s.counts.aquarium || 0) + (s.counts.grand_hotel || 0) >= 1 ? "1/1" : "0/1"} \u5730\u6807`
    }
  ];
  var POLICIES = [
    {
      id: "green_subsidy",
      name: "\u7EFF\u8272\u73AF\u4FDD\u8865\u8D34",
      tier: 1,
      upkeep: 28,
      happyBonus: 6,
      pollutionMult: 0.72,
      desc: "\u5168\u57CE\u6C61\u67D3 -28%\uFF0C\u5E02\u6C11\u5E78\u798F +6"
    },
    {
      id: "free_transit",
      name: "\u514D\u8D39\u516C\u5171\u4EA4\u901A",
      tier: 2,
      upkeep: 42,
      happyBonus: 8,
      commercialMult: 1.15,
      desc: "\u5546\u4E1A\u7A0E\u6536 +15%\uFF0C\u5E02\u6C11\u5E78\u798F +8"
    },
    {
      id: "business_grant",
      name: "\u62DB\u5546\u5F15\u8D44\u8BA1\u5212",
      tier: 2,
      upkeep: 36,
      industrialMult: 1.22,
      commercialMult: 1.1,
      desc: "\u4EA7\u4E1A\u7A0E\u6536 +22%\uFF0C\u5546\u4E1A\u7A0E\u6536 +10%"
    },
    {
      id: "universal_care",
      name: "\u5168\u6C11\u5065\u5EB7\u4FDD\u969C",
      tier: 3,
      upkeep: 65,
      happyBonus: 11,
      growthMult: 1.35,
      desc: "\u5206\u533A\u5347\u7EA7\u901F\u5EA6 +35%\uFF0C\u5E02\u6C11\u5E78\u798F +11"
    },
    {
      id: "night_market",
      name: "\u661F\u5149\u591C\u7ECF\u6D4E",
      tier: 3,
      upkeep: 30,
      tourismMult: 1.4,
      commercialMult: 1.12,
      happyBonus: 4,
      desc: "\u6587\u65C5\u6536\u5165 +40%\uFF0C\u5546\u4E1A +12%\uFF0C\u5E78\u798F +4"
    }
  ];
  var CITY_EVENTS = [
    {
      id: "tech_fair",
      title: "\u521B\u5BA2\u79D1\u6280\u5609\u5E74\u534E",
      desc: "\u672C\u5730\u9752\u5E74\u521B\u4E1A\u8005\u5E0C\u671B\u4E3E\u529E\u4E3A\u671F\u4E00\u5468\u7684\u79D1\u6280\u96C6\u5E02\uFF0C\u5411\u5E02\u957F\u7533\u8BF7\u573A\u5730\u4E0E\u8865\u8D34\u652F\u6301\u3002",
      choiceA: { label: "\u8D44\u52A9\u4E3E\u529E (-$380)", cash: -380, happy: 9, buffDays: 6, incomeMult: 1.2, result: "\u5609\u5E74\u534E\u706B\u7206\u5168\u57CE\uFF0C\u5E78\u798F\u4E0E\u5546\u4E1A\u53CC\u53CC\u98D9\u5347\uFF01" },
      choiceB: { label: "\u6536\u53D6\u5C55\u4F4D\u8D39 (+$460)", cash: 460, happy: -2, buffDays: 0, incomeMult: 1, result: "\u5E02\u8D22\u653F\u5165\u8D26 $460\uFF0C\u6D3B\u52A8\u5E73\u987A\u843D\u5E55\u3002" }
    },
    {
      id: "green_day",
      title: "\u5168\u6C11\u690D\u6811\u751F\u6001\u65E5",
      desc: "\u73AF\u4FDD\u5FD7\u613F\u8005\u5021\u8BAE\u5728\u5168\u57CE\u5F00\u5C55\u4E49\u52A1\u690D\u6811\u4E0E\u793E\u533A\u7F8E\u5316\u6D3B\u52A8\u3002",
      choiceA: { label: "\u91C7\u8D2D\u6811\u82D7 (-$260)", cash: -260, happy: 10, buffDays: 8, incomeMult: 1.05, result: "\u5168\u57CE\u7EFF\u610F\u76CE\u7136\uFF0C\u7A7A\u6C14\u66F4\u6E05\u65B0\uFF0C\u5E02\u6C11\u70B9\u8D5E\uFF01" },
      choiceB: { label: "\u5E02\u6C11\u81EA\u53D1\u7EC4\u7EC7 ($0)", cash: 0, happy: 3, buffDays: 0, incomeMult: 1, result: "\u5FD7\u613F\u8005\u4EEC\u5728\u793E\u533A\u79CD\u4E0B\u4E86\u65B0\u7EFF\u3002" }
    },
    {
      id: "fire_alert",
      title: "\u5DE5\u4E1A\u533A\u706B\u60C5\u8B66\u62A5",
      desc: "\u4E00\u5904\u4ED3\u5E93\u7535\u7EBF\u77ED\u8DEF\u5F15\u53D1\u706B\u60C5\uFF01\u6D88\u9632\u7CFB\u7EDF\u8986\u76D6\u60C5\u51B5\u5C06\u51B3\u5B9A\u5904\u7F6E\u6210\u672C\u3002",
      requiresService: "fire",
      choiceA: { label: "\u6D88\u9632\u7D27\u6025\u51FA\u8B66", cash: -220, cashIfCovered: 320, happy: 5, happyIfCovered: 8, buffDays: 0, incomeMult: 1, result: "\u6D88\u9632\u5B98\u5175\u706B\u901F\u6251\u706D\u9669\u60C5\uFF01" },
      choiceB: { label: "\u4F01\u4E1A\u81EA\u884C\u5904\u7406", cash: 0, cashIfCovered: 180, happy: -7, happyIfCovered: 3, buffDays: 0, incomeMult: 1, result: "\u706B\u60C5\u867D\u5DF2\u63A7\u5236\uFF0C\u4F46\u5E02\u6C11\u547C\u5401\u52A0\u5F3A\u6D88\u9632\u8986\u76D6\u3002" }
    },
    {
      id: "music_fest",
      title: "\u590F\u65E5\u6EE8\u6D77\u97F3\u4E50\u8282",
      desc: "\u77E5\u540D\u4E50\u56E2\u8BA1\u5212\u6765\u6211\u5E02\u4E3E\u529E\u9732\u5929\u97F3\u4E50\u8282\uFF0C\u9884\u8BA1\u5438\u5F15\u5468\u8FB9\u5927\u91CF\u6E38\u5BA2\uFF01",
      choiceA: { label: "\u5B98\u65B9\u5408\u529E (-$500)", cash: -500, happy: 11, buffDays: 7, incomeMult: 1.28, result: "\u5168\u57CE\u6CB8\u817E\uFF01\u9152\u5E97\u5546\u5708\u7206\u6EE1\uFF0C\u6587\u65C5\u6536\u5165\u5927\u6DA8\uFF01" },
      choiceB: { label: "\u9881\u53D1\u8BB8\u53EF (+$350)", cash: 350, happy: 4, buffDays: 0, incomeMult: 1, result: "\u8F7B\u677E\u6536\u83B7\u573A\u5730\u8BB8\u53EF\u8D39\u4E0E\u597D\u8BC4\uFF01" }
    },
    {
      id: "investor_visit",
      title: "\u8DE8\u56FD\u603B\u90E8\u8003\u5BDF\u56E2",
      desc: "\u4E00\u5BB6\u660E\u661F\u79D1\u6280\u96C6\u56E2\u6B63\u5728\u8003\u5BDF\u6211\u5E02\u8425\u5546\u73AF\u5883\uFF0C\u8003\u8651\u8BBE\u7ACB\u533A\u57DF\u7814\u53D1\u4E2D\u5FC3\u3002",
      choiceA: { label: "\u7A0E\u6536\u51CF\u514D\u5F15\u51E4 (-$300)", cash: -300, happy: 6, buffDays: 8, incomeMult: 1.24, result: "\u4F01\u4E1A\u6B63\u5F0F\u843D\u6237\uFF01\u5E26\u52A8\u8FDE\u7EED\u6570\u65E5\u4EA7\u7A0E\u9AD8\u589E\u957F\u3002" },
      choiceB: { label: "\u6309\u6807\u51C6\u62DB\u5546 (+$600)", cash: 600, happy: 1, buffDays: 0, incomeMult: 1, result: "\u7B7E\u8BA2\u6807\u51C6\u5408\u4F5C\u534F\u8BAE\uFF0C\u9996\u7B14\u62DB\u5546\u91D1\u5165\u8D26\u3002" }
    },
    {
      id: "marathon",
      title: "\u56FD\u9645\u57CE\u5E02\u9A6C\u62C9\u677E",
      desc: "\u4F53\u80B2\u5C40\u63D0\u8BAE\u6CBF\u57CE\u5E02\u5927\u9053\u4E3E\u529E\u9996\u5C4A\u534A\u7A0B\u9A6C\u62C9\u677E\u8D5B\uFF0C\u5C55\u73B0\u57CE\u5E02\u98CE\u8C8C\u3002",
      choiceA: { label: "\u9AD8\u89C4\u683C\u627F\u529E (-$420)", cash: -420, happy: 12, buffDays: 6, incomeMult: 1.18, result: "\u8D5B\u4E8B\u76F4\u64AD\u4F20\u904D\u5168\u56FD\uFF0C\u5E02\u6C11\u81EA\u8C6A\u611F\u7206\u68DA\uFF01" },
      choiceB: { label: "\u4E3E\u529E\u793E\u533A\u5065\u5EB7\u8DD1 (-$80)", cash: -80, happy: 5, buffDays: 0, incomeMult: 1, result: "\u8F7B\u5DE7\u6E29\u99A8\u7684\u5E02\u6C11\u5065\u8EAB\u6D3B\u52A8\u5E7F\u53D7\u597D\u8BC4\u3002" }
    },
    {
      id: "storm_test",
      title: "\u5F3A\u964D\u96E8\u6392\u6C34\u5927\u8003",
      desc: "\u6C14\u8C61\u53F0\u53D1\u5E03\u5F3A\u5BF9\u6D41\u66B4\u96E8\u9884\u8B66\uFF0C\u8003\u9A8C\u57CE\u5E02\u57FA\u7840\u8BBE\u65BD\u4E0E\u5E94\u6025\u51C6\u5907\u3002",
      requiresService: "health",
      choiceA: { label: "\u5168\u9762\u9632\u6C5B\u8C03\u5EA6 (-$240)", cash: -240, cashIfCovered: 260, happy: 6, happyIfCovered: 9, buffDays: 0, incomeMult: 1, result: "\u57CE\u5E02\u5B89\u7136\u5EA6\u8FC7\u66B4\u96E8\uFF0C\u5E02\u653F\u5E94\u6025\u83B7\u76DB\u8D5E\uFF01" },
      choiceB: { label: "\u5E38\u89C4\u503C\u5B88 ($0)", cash: 0, cashIfCovered: 100, happy: -6, happyIfCovered: 2, buffDays: 0, incomeMult: 1, result: "\u5C40\u90E8\u8DEF\u9762\u79EF\u6C34\u5DF2\u9000\u53BB\uFF0C\u90E8\u5206\u5E02\u6C11\u7565\u6709\u6028\u8A00\u3002" }
    },
    {
      id: "edu_award",
      title: "\u9752\u5E74\u5B66\u8005\u79D1\u7814\u7A81\u7834",
      desc: "\u672C\u5E02\u5E08\u751F\u5728\u65B0\u80FD\u6E90\u4E0E\u57CE\u5E02\u89C4\u5212\u7ADE\u8D5B\u4E2D\u65A9\u83B7\u91D1\u5956\uFF01",
      choiceA: { label: "\u8BBE\u7ACB\u5E02\u957F\u5956\u5B66\u91D1 (-$320)", cash: -320, happy: 10, buffDays: 7, incomeMult: 1.16, result: "\u5168\u57CE\u6380\u8D77\u4E86\u5D07\u5C1A\u79D1\u521B\u4E0E\u5B9E\u5E72\u7684\u65B0\u98CE\u5C1A\uFF01" },
      choiceB: { label: "\u516C\u5F00\u8868\u5F70\u5609\u5956 (+$280)", cash: 280, happy: 5, buffDays: 0, incomeMult: 1, result: "\u4E0A\u7EA7\u62E8\u4ED8\u79D1\u6559\u5956\u52B1\u91D1\uFF0C\u5E02\u6C11\u6B22\u6B23\u9F13\u821E\uFF01" }
    },
    {
      id: "hearing_tod",
      title: "\u542C\u8BC1\u4F1A\uFF1A\u8001\u8857\u5835\u8F66\u600E\u4E48\u6CBB\uFF1F",
      isHearing: true,
      knowledgeNote: "\u8BF1\u53D1\u9700\u6C42\u5B9A\u5F8B\uFF1A\u5355\u7EAF\u62D3\u5BBD\u8F66\u9053\u53EA\u4F1A\u5F15\u6765\u66F4\u591A\u79C1\u5BB6\u8F66\uFF0CTOD \u516C\u4EA4\u4E0E\u6797\u836B\u6B65\u884C\u624D\u662F\u6CBB\u5835\u826F\u7B56\u3002",
      desc: "\u5E02\u4E2D\u5FC3\u65E9\u665A\u9AD8\u5CF0\u62E5\u5835\uFF0C\u89C4\u5212\u542C\u8BC1\u4F1A\u4E0A\u51FA\u73B0\u300C\u53D1\u5C55\u516C\u4EA4\u6797\u836B\u9053\u300D\u4E0E\u300C\u62C6\u9664\u516C\u56ED\u6269\u5BBD\u9A6C\u8DEF\u300D\u4E24\u79CD\u65B9\u6848\u3002",
      choiceA: { label: "\u4F18\u5148\u516C\u4EA4\u4E0E\u6797\u836B\u9053 (-$260)", cash: -260, happy: 11, buffDays: 7, incomeMult: 1.18, result: "\u89C4\u5212\u4E13\u5BB6\u4E00\u81F4\u8D5E\u8D4F\uFF01\u9075\u5FAA TOD \u539F\u5219\uFF0C\u5546\u5708\u5BA2\u6D41\u4E0E\u901A\u884C\u53CC\u4E30\u6536\uFF01" },
      choiceB: { label: "\u7F29\u51CF\u7EFF\u5316\u62D3\u5BBD\u8F66\u9053 (+$180)", cash: 180, happy: -5, buffDays: 0, incomeMult: 1, result: "\u77ED\u671F\u7701\u4E86\u9884\u7B97\uFF0C\u4F46\u300C\u8BF1\u53D1\u9700\u6C42\u300D\u4EE4\u79C1\u5BB6\u8F66\u6FC0\u589E\uFF0C\u5E02\u6C11\u9887\u6709\u6028\u8A00\u3002" }
    },
    {
      id: "hearing_sponge",
      title: "\u542C\u8BC1\u4F1A\uFF1A\u6D77\u7EF5\u57CE\u5E02\u9632\u6D9D\u6539\u9020",
      isHearing: true,
      knowledgeNote: "\u6D77\u7EF5\u57CE\u5E02\u901A\u8FC7\u900F\u6C34\u94FA\u88C5\u4E0E\u516C\u56ED\u6E7F\u5730\u84C4\u6C34\u7F13\u6392\uFF0C\u6BD4\u5355\u7EAF\u4FEE\u6DF1\u6392\u6C61\u7BA1\u66F4\u5177\u957F\u671F\u751F\u6001\u4EF7\u503C\u3002",
      desc: "\u96E8\u5B63\u4E34\u8FD1\uFF0C\u6C34\u52A1\u5C40\u5EFA\u8BAE\u5728\u793E\u533A\u5E7F\u573A\u4E0E\u516C\u56ED\u589E\u8BBE\u96E8\u6C34\u82B1\u56ED\u4E0E\u900F\u6C34\u94FA\u88C5\uFF0C\u6253\u9020\u6D77\u7EF5\u57CE\u5E02\u3002",
      choiceA: { label: "\u5EFA\u8BBE\u6D77\u7EF5\u7EFF\u5730\u7CFB\u7EDF (-$300)", cash: -300, happy: 10, buffDays: 8, incomeMult: 1.15, result: "\u66B4\u96E8\u88AB\u516C\u56ED\u6E7F\u5730\u6E29\u67D4\u5438\u7EB3\u5E76\u5FAA\u73AF\u5229\u7528\uFF0C\u8363\u83B7\u56FD\u5BB6\u7EA7\u6D77\u7EF5\u57CE\u5E02\u793A\u8303\u5956\uFF01" },
      choiceB: { label: "\u6682\u7F13\u6539\u9020\u7EF4\u6301\u73B0\u72B6 ($0)", cash: 0, happy: -3, buffDays: 0, incomeMult: 1, result: "\u7701\u4E0B\u4E86\u5F53\u4E0B\u7ECF\u8D39\uFF0C\u4F46\u96E8\u5B63\u5185\u6D9D\u98CE\u9669\u4F9D\u7136\u5B58\u5728\u3002" }
    }
  ];
  var MAPS = [
    {
      id: "sunny_bay",
      name: "\u6674\u6E7E\u5927\u90FD\u4F1A",
      en: "SUNNY BAY",
      desc: "48\xD748 \u5B8F\u5927\u6EE8\u6D77\u5E73\u539F\uFF1A\u4E2D\u5FC3 16\xD716 \u8D77\u6B65\uFF0C\u4E1C\u8DE8\u5927\u6CB3\u3001\u5357\u4E34\u78A7\u6E7E\u3001\u5317\u501A\u677E\u5CAD\uFF0C\u652F\u6301\u56DB\u5411\u62D3\u57CE\u81F3 36 \u533A\uFF01",
      startCash: 3600,
      tourismBonus: 1,
      color: "#0EA5E9",
      cityHallPos: [23, 22],
      highwayRow: 23,
      starterRoads: [
        [23, 23],
        [22, 23],
        [24, 23],
        [23, 24]
      ],
      // 返回 'grass' | 'water' | 'sand' | 'hill'（完整覆盖 48×48 = 2,304 格，全部 36 区陆路贯通且大河海湾可自由架桥！）
      terrainAt(x, y) {
        if ((x === 29 || x === 30) && (y === 29 || y === 30)) return "water";
        const eastRiverX = 34 + Math.round(Math.sin(y * 0.16) * 1.1);
        if ((x === eastRiverX || x === eastRiverX + 1) && y >= 2 && y <= 44) return "water";
        const bayLine = 45 - (x >= 18 && x <= 32 ? 1 : 0);
        if (y >= bayLine) return "water";
        if (x >= 46 && y >= 20) return "water";
        if (x >= 28 && x <= 31 && y >= 28 && y <= 31 || y === bayLine - 1 && x <= 45 || x === 45 && y >= 20 && y < bayLine) {
          return "sand";
        }
        if (y <= 3 && (x <= 18 || x >= 38)) return "hill";
        if (x + y <= 10) return "hill";
        return "grass";
      }
    },
    {
      id: "twin_rivers",
      name: "\u53CC\u6CB3\u5927\u7EFF\u8C37",
      en: "TWIN RIVERS",
      desc: "48\xD748 \u5B8F\u9614\u53CC\u6CB3\u6D41\u57DF\uFF1A\u58EE\u4E3D\u53CC\u6CB3\u7A7F\u57CE\u5165\u6D77\uFF0C\u6700\u9002\u5408\u89C4\u5212\u5E02\u4E2D\u5FC3\u706B\u8F66\u7AD9\u3001\u8DE8\u6CB3\u94C1\u8DEF\u5927\u6865\u4E0E\u591A\u4E2D\u5FC3\u90FD\u5E02\u5708\uFF01",
      startCash: 3800,
      tourismBonus: 1.08,
      color: "#10B981",
      cityHallPos: [22, 22],
      highwayRow: 23,
      starterRoads: [
        [22, 23],
        [21, 23],
        [23, 23],
        [24, 23]
      ],
      terrainAt(x, y) {
        const mainR = 28 + Math.round(Math.sin(y * 0.14) * 0.9);
        if ((x === mainR || x === mainR + 1) && y >= 2) return "water";
        const eastR = 39 + Math.round(Math.cos(y * 0.13) * 0.8);
        if ((x === eastR || x === eastR + 1) && y >= 4) return "water";
        if ((x === 11 || x === 12) && y >= 6 && y <= 43) return "water";
        if (y >= 46 && (x >= 26 && x <= 42)) return "water";
        if (y === 45 && x >= 25 && x <= 43 || (x === 25 || x === 43) && y >= 46) {
          return "sand";
        }
        if (y <= 3 && (x <= 10 || x >= 42)) return "hill";
        if (x <= 2 && y <= 14) return "hill";
        return "grass";
      }
    },
    {
      id: "emerald_coast",
      name: "\u7FE1\u7FE0\u5343\u5C9B\u6E7E",
      en: "EMERALD COAST",
      desc: "48\xD748 \u9633\u5149\u7FA4\u5C9B\u4E0E\u8DE8\u6D77\u6D77\u5CE1\uFF1A\u7FA4\u5C9B\u661F\u7F57\u68CB\u5E03\uFF0C\u94FA\u8BBE\u8DE8\u6D77\u9AD8\u67B6\u8F7B\u8F68\u4E0E\u9AD8\u901F\u5927\u6865\uFF0C\u4EAB\u6587\u65C5\u89C2\u5149\u6536\u5165 +20%\uFF01",
      startCash: 4e3,
      tourismBonus: 1.2,
      color: "#8B5CF6",
      cityHallPos: [23, 23],
      highwayRow: 24,
      starterRoads: [
        [23, 24],
        [22, 24],
        [24, 24],
        [23, 25]
      ],
      terrainAt(x, y) {
        const isVerticalCauseway = y === 5 || y === 6 || y === 23 || y === 24 || y === 41 || y === 42;
        const isHorizontalCauseway = x === 23 || x === 24;
        const westStrait = (x === 14 || x === 15) && !isVerticalCauseway;
        const eastStrait = (x === 33 || x === 34) && !isVerticalCauseway;
        const northStrait = (y === 13 || y === 14) && !isHorizontalCauseway;
        const southStrait = (y === 34 || y === 35) && !isHorizontalCauseway;
        const centerLagoon = (x === 29 || x === 30) && (y === 20 || y === 21);
        const outerBay = y >= 46 && x >= 10 && x <= 38 || x >= 46 && y >= 10 && y <= 38;
        if (westStrait || eastStrait || northStrait || southStrait || centerLagoon || outerBay) return "water";
        const isCausewaySand = (x === 14 || x === 15 || x === 33 || x === 34) && isVerticalCauseway || (y === 13 || y === 14 || y === 34 || y === 35) && isHorizontalCauseway;
        const nearLagoon = x >= 28 && x <= 31 && y >= 19 && y <= 22;
        const nearOuterBay = y === 45 && x >= 10 && x <= 38 || x === 45 && y >= 10 && y <= 38;
        if (isCausewaySand || nearLagoon || nearOuterBay) return "sand";
        if (x <= 4 && y <= 4 || x >= 43 && y <= 4) return "hill";
        return "grass";
      }
    }
  ];
  var MAP_BY_ID = Object.fromEntries(MAPS.map((m) => [m.id, m]));

  // src/knowledge.js
  var SCHOLAR_RANKS = [
    { min: 0, title: "\u89C1\u4E60\u57CE\u5EFA\u5458", en: "Junior Planner", badge: "\u{1F331}", color: "#94A3B8" },
    { min: 6, title: "\u57CE\u5E02\u89C4\u5212\u5E08", en: "Urban Planner", badge: "\u{1F4D0}", color: "#38BDF8" },
    { min: 14, title: "\u8D44\u6DF1\u603B\u5EFA\u7B51\u5E08", en: "Chief Architect", badge: "\u{1F3DB}", color: "#A78BFA" },
    { min: 22, title: "\u8054\u5408\u56FD\u4EBA\u5C45\u5BFC\u5E08", en: "UN-Habitat Laureate", badge: "\u{1F30D}", color: "#FBBF24" }
  ];
  function getScholarRank(unlockedCount) {
    let pick = SCHOLAR_RANKS[0];
    for (const r of SCHOLAR_RANKS) {
      if (unlockedCount >= r.min) pick = r;
    }
    return pick;
  }
  var CITY_KNOWLEDGE = {
    road: {
      id: "road",
      cat: "roads",
      concept: "\u8DEF\u7F51\u8FDE\u901A\u6027\u4E0E\u300C\u8BF1\u53D1\u9700\u6C42\u300D",
      en: "Street Connectivity & Induced Demand",
      city: "\u5DF4\u585E\u7F57\u90A3 \xB7 \u6269\u5C55\u533A\u68CB\u76D8\u8DEF\u7F51",
      summary: "\u7EC6\u5BC6\u8FDE\u901A\u7684\u68CB\u76D8\u8DEF\u7F51\u6BD4\u5355\u4E00\u5BBD\u9A6C\u8DEF\u66F4\u80FD\u5206\u6563\u8F66\u6D41\uFF1B\u5355\u7EAF\u52A0\u5BBD\u9053\u8DEF\u5F80\u5F80\u53EA\u4F1A\u8BF1\u53D1\u66F4\u591A\u79C1\u5BB6\u8F66\uFF0C\u5BFC\u81F4\u518D\u5EA6\u62E5\u5835\u3002",
      ruleTip: "\u4FDD\u6301\u9053\u8DEF\u4E0E\u5E02\u653F\u5385\u8FDE\u901A\u53EF\u4EAB +8% \u7A0E\u6536\uFF0C\u652F\u6301\u8DE8\u6CB3\u67B6\u6865\u4E0E\u66F2\u7EBF\u89C4\u5212\uFF0C\u540E\u671F\u5347\u7EA7\u6797\u836B\u5927\u9053\u7F13\u89E3\u62E5\u5835\u3002"
    },
    avenue: {
      id: "avenue",
      cat: "roads",
      concept: "\u6797\u836B\u5ECA\u9053\u4E0E\u300C\u57CE\u5E02\u70ED\u5C9B\u964D\u6E29\u300D",
      en: "Urban Tree Canopy & Cool Corridors",
      city: "\u5DF4\u9ECE \xB7 \u5965\u65AF\u66FC\u6797\u836B\u5927\u9053",
      summary: "\u884C\u9053\u6811\u51A0\u5C42\u901A\u8FC7\u84B8\u817E\u4E0E\u906E\u836B\u53EF\u8BA9\u8857\u9053\u5730\u8868\u964D\u6E29 3\u20136\xB0C\uFF0C\u540C\u65F6\u963B\u9694\u6C7D\u8F66\u5C3E\u6C14\u4E0E\u4EA4\u901A\u566A\u97F3\uFF0C\u663E\u8457\u63D0\u5347\u6CBF\u8857\u5730\u4EF7\u3002",
      ruleTip: "\u53EF\u5728\u67CF\u6CB9\u8DEF\u4E0A\u8865\u5DEE\u4EF7\u5347\u7EA7\u4E3A\u6797\u836B\u5927\u9053\uFF0C\u65E2\u63D0\u901F\u4EA4\u901A\u901A\u884C\u5EA6\uFF0C\u53C8\u81EA\u5E26 1.8 \u683C\u5438\u6C61\u51C0\u5316\u5E76\u652F\u6301\u8DE8\u6CB3\u666F\u89C2\u6865\u3002"
    },
    highway: {
      id: "highway",
      cat: "roads",
      concept: "\u5FEB\u901F\u8DEF\u73AF\u7F51\u4E0E\u7ACB\u4F53\u4E92\u901A\u7ACB\u4EA4",
      en: "Urban Expressways & Grade-Separated Interchanges",
      city: "\u4E1C\u4EAC\u9996\u90FD\u9AD8\u901F & \u5FB7\u56FD\u73AF\u57CE\u5FEB\u901F\u8DEF",
      summary: "\u65E0\u7EA2\u7EFF\u706F\u7684\u5C01\u95ED\u5FEB\u901F\u8DEF\u627F\u62C5\u8DE8\u533A\u957F\u8DDD\u79BB\u8D27\u8FD0\u4E0E\u9AD8\u901F\u901A\u52E4\uFF0C\u5C06\u8FC7\u5883\u8F66\u6D41\u4ECE\u5C45\u4F4F\u8857\u533A\u5265\u79BB\uFF0C\u786E\u4FDD\u5927\u90FD\u4F1A\u591A\u4E2D\u5FC3\u9AD8\u6548\u8054\u52A8\u3002",
      ruleTip: "\u7528\u57CE\u5E02\u9AD8\u901F\u4E32\u8054 48\xD748 \u4E1C\u897F\u5357\u5317\u5404\u5927\u884C\u653F\u65B0\u533A\uFF0C\u652F\u6301\u9AD8\u67B6\u4E0E\u8DE8\u6CB3\u5927\u6865\uFF0C\u663E\u8457\u63D0\u5347\u5168\u57CE\u4EA4\u901A\u901A\u884C\u5EA6\uFF01"
    },
    bus_stop: {
      id: "bus_stop",
      cat: "transit",
      concept: "TOD \u516C\u4EA4\u5BFC\u5411\u5F00\u53D1\u6A21\u5F0F",
      en: "Transit-Oriented Development (TOD)",
      city: "\u4E1C\u4EAC\u6DA9\u8C37 & \u5DF4\u897F\u5E93\u91CC\u8482\u5DF4 BRT",
      summary: "\u4EE5\u516C\u5171\u4EA4\u901A\u7AD9\u70B9\u4E3A\u6838\u5FC3\uFF0C\u5728\u6B65\u884C 400\u2013800 \u7C73\u534A\u5F84\u5185\u9AD8\u5BC6\u5EA6\u590D\u5408\u5E03\u5C40\u5546\u4E1A\u4E0E\u5C45\u4F4F\uFF0C\u5927\u5E45\u964D\u4F4E\u79C1\u5BB6\u8F66\u4F9D\u8D56\u5E76\u500D\u589E\u5546\u5708\u5BA2\u6D41\u3002",
      ruleTip: "\u5C06\u516C\u4EA4\u67A2\u7EBD\u5EFA\u5728\u5546\u4E1A\u8857\u4E0E\u4F4F\u5B85\u4EA4\u754C\u5904\uFF0C4.0 \u683C\u5185\u5546\u4E1A\u7A0E\u6536\u6700\u9AD8 +22%\uFF0C\u5E76\u663E\u8457\u62C9\u5347\u5168\u57CE\u4EA4\u901A\u901A\u884C\u5EA6\uFF01"
    },
    metro_track: {
      id: "metro_track",
      cat: "transit",
      concept: "\u5730\u4E0A\u9AD8\u67B6\u8F7B\u8F68\u4E0E\u7ACB\u4F53\u8F68\u4EA4\u8D70\u5ECA",
      en: "Elevated Viaduct Metro & Multi-Level Transit",
      city: "\u829D\u52A0\u54E5\u9AD8\u67B6\u73AF\u7EBF (The L) & \u91CD\u5E86\u5355\u8F68",
      summary: "\u9AD8\u67B6\u8F7B\u8F68\u9020\u4EF7\u4EC5\u4E3A\u6DF1\u57CB\u5730\u94C1\u7684\u4E09\u5206\u4E4B\u4E00\uFF0C\u53EF\u6CBF\u4E3B\u5E72\u9053\u51CC\u7A7A\u8DE8\u8D8A\u8F66\u6D41\u4E0E\u6CB3\u8C37\uFF1B\u914D\u5408\u5730\u4E0B\u96A7\u9053\u7075\u6D3B\u5207\u6362\u6807\u9AD8\uFF0C\u6784\u5EFA\u4E09\u7EF4\u7ACB\u4F53\u90FD\u5E02\u4EA4\u901A\u3002",
      ruleTip: "\u652F\u6301 +10m \u9AD8\u67B6\u76F4\u63A5\u8DE8\u8D8A\u65E2\u6709\u9053\u8DEF\u4E0E\u6CB3\u6D41\uFF0C\u4E5F\u53EF\u5207\u6362 -10m \u4E0B\u7A7F\u5730\u4E0B\u96A7\u9053\uFF0C\u8FDE\u63A5\u8F7B\u8F68\u7AD9\u540E\u81EA\u52A8\u53D1\u8F66\uFF01"
    },
    metro_station: {
      id: "metro_station",
      cat: "transit",
      concept: "\u9AD8\u5BC6\u8F68\u4EA4\u7AD9\u70B9\u4E0E\u300C\u7AD9\u57CE\u4E00\u4F53\u5316\u300D",
      en: "Rapid Transit Stations & Station-City Integration",
      city: "\u9999\u6E2F\u6E2F\u94C1\u4E0A\u76D6 & \u65B0\u52A0\u5761 MRT \u67A2\u7EBD",
      summary: "\u73B0\u4EE3\u8F68\u4EA4\u7AD9\u70B9\u4E0E\u5546\u4E1A\u3001\u5199\u5B57\u697C\u548C\u793E\u533A\u65E0\u7F1D\u878D\u5408\uFF0C\u6BCF\u5C0F\u65F6\u5355\u5411\u8FD0\u80FD\u53EF\u8FBE\u6570\u4E07\u4EBA\u6B21\uFF0C\u662F\u8D85\u5927\u90FD\u4F1A\u544A\u522B\u5927\u5835\u8F66\u7684\u6838\u5FC3\u5F15\u64CE\u3002",
      ruleTip: "\u8986\u76D6\u534A\u5F84\u9AD8\u8FBE 5.5 \u683C\uFF0C\u8FDE\u901A\u9AD8\u67B6\u8F7B\u8F68\u540E\u5927\u5E45\u62C9\u5347\u5BA2\u6D41\u4E0E\u5730\u4EF7\uFF0C\u52A9\u529B\u9AD8\u5BC6\u4F4F\u5B85\u4E0E CBD \u5FEB\u901F\u51B2\u523A Lv.3\uFF01"
    },
    rail_track: {
      id: "rail_track",
      cat: "transit",
      concept: "\u8DE8\u6CB3\u94C1\u8DEF\u5927\u6865\u4E0E\u57CE\u9645\u53CC\u7EBF\u52A8\u8109",
      en: "Double-Track Intercity Rail & River Viaducts",
      city: "\u745E\u58EB\u8054\u90A6\u94C1\u8DEF & \u65E5\u672C\u65B0\u5E72\u7EBF\u90FD\u5E02\u5708",
      summary: "\u53CC\u7EBF\u7535\u6C14\u5316\u94C1\u8DEF\u5141\u8BB8\u4E0A\u4E0B\u884C\u5217\u8F66\u5168\u5929\u5019\u9AD8\u5BC6\u5EA6\u5BF9\u5F00\uFF0C\u91C7\u7528\u5927\u8DE8\u5EA6\u62F1\u5F62\u94C1\u8DEF\u6865\u8DE8\u8D8A\u5BBD\u9614\u6C5F\u6CB3\uFF0C\u628A\u536B\u661F\u65B0\u57CE\u7D27\u5BC6\u878D\u5165\u534A\u5C0F\u65F6\u90FD\u5E02\u5708\u3002",
      ruleTip: "\u5728\u8F68\u4EA4\u5DE5\u5177\u680F\u5207\u6362\u300C\u76F4\u7EBF / \u66F2\u7EBF\u300D\u4E0E\u6807\u9AD8\uFF08-10m/0m/+10m\uFF09\uFF0C\u8F7B\u677E\u62C9\u51FA\u8DE8\u6CB3\u94C1\u8DEF\u5927\u6865\u8FDE\u63A5\u5E02\u4E2D\u5FC3\u706B\u8F66\u7AD9\uFF01"
    },
    rail_hub: {
      id: "rail_hub",
      cat: "transit",
      concept: "\u591A\u5F0F\u8054\u8FD0\u4E2D\u592E\u706B\u8F66\u7AD9\u67A2\u7EBD",
      en: "Central Multimodal Rail Hub",
      city: "\u67CF\u6797\u4E2D\u592E\u8F66\u7AD9 & \u4EAC\u90FD\u7AD9\u7EFC\u5408\u4F53",
      summary: "\u83F1\u5F62\u91C7\u5149\u7A79\u9876\u5C06\u57CE\u9645\u94C1\u8DEF\u3001\u9AD8\u67B6\u8F7B\u8F68\u3001\u516C\u4EA4\u4E0E\u5546\u4E1A\u6B65\u884C\u8857\u5782\u76F4\u53E0\u5408\u4E8E\u57CE\u5E02\u5730\u7406\u4E2D\u5FC3\uFF0C\u5F62\u6210\u8F90\u5C04\u5168\u57CE\u7684\u8D85\u7EA7\u5BA2\u6D41\u5F15\u64CE\u4E0E\u6587\u5316\u5730\u6807\u3002",
      ruleTip: "\u62E5\u6709 7.2 \u683C\u8D85\u5927 TOD \u8F90\u5C04\u534A\u5F84\u3001\u5168\u57CE +4 \u5E78\u798F\u4E0E\u6BCF\u65E5 +$95 \u6587\u65C5\u6536\u76CA\uFF0C\u8FDE\u63A5\u53CC\u5411\u94C1\u8DEF\u5373\u53EF\u89E6\u53D1\u8F68\u4EA4\u5927\u90FD\u4F1A\u53D1\u73B0\uFF01"
    },
    residential: {
      id: "residential",
      cat: "zones",
      concept: "\u300C15 \u5206\u949F\u751F\u6D3B\u5708\u300D\u4EBA\u672C\u89C4\u5212",
      en: "The 15-Minute City",
      city: "\u5DF4\u9ECE \xB7 15\u5206\u949F\u751F\u6D3B\u5708\u8BA1\u5212",
      summary: "\u57CE\u5E02\u89C4\u5212\u5B66\u8005\u5361\u6D1B\u65AF\xB7\u83AB\u96F7\u8BFA\u63D0\u51FA\uFF1A\u5E02\u6C11\u6B65\u884C\u6216\u9A91\u884C 15 \u5206\u949F\u5185\u5373\u53EF\u6EE1\u8DB3\u5C45\u4F4F\u3001\u533B\u7597\u3001\u6559\u80B2\u3001\u516C\u56ED\u4E0E\u8D2D\u7269\u9700\u6C42\uFF0C\u5E78\u798F\u611F\u6700\u9AD8\u3002",
      ruleTip: "\u4F4F\u5B85\u5468\u8FB9\u8986\u76D6 \u22653 \u9879\u516C\u5171\u670D\u52A1/\u7EFF\u5730\u5373\u53EF\u6FC0\u6D3B\u300C15\u5206\u949F\u751F\u6D3B\u5708\u300D\u534F\u540C\uFF0C\u5730\u4EF7 +15%\u3001\u5347\u7EA7 Lv.3 \u63D0\u901F +40%\uFF01"
    },
    villa: {
      id: "villa",
      cat: "zones",
      concept: "\u82B1\u56ED\u4F4E\u5BC6\u4F4F\u533A\u4E0E\u6EE8\u6C34\u666F\u89C2\u68AF\u5EA6",
      en: "Garden Suburb & Waterfront Gradient",
      city: "\u65B0\u52A0\u5761\u5723\u6DD8\u6C99\u6E7E & \u5C3C\u65AF\u851A\u84DD\u6D77\u5CB8",
      summary: "\u5C06\u9AD8\u666F\u89C2\u4EF7\u503C\u7684\u4F4E\u5BC6\u5EAD\u9662\u4F4F\u5B85\u5E03\u7F6E\u5728\u6D77\u5CB8\u4E0E\u516C\u56ED\u7EFF\u5E26\u524D\u7F18\uFF0C\u628A\u9AD8\u5BC6\u5546\u4F4F\u697C\u5B87\u7F6E\u4E8E\u8179\u5730\uFF0C\u53EF\u5F62\u6210\u9519\u843D\u901A\u900F\u7684\u57CE\u5E02\u5929\u9645\u7EBF\u4E0E\u6D77\u98CE\u5ECA\u9053\u3002",
      ruleTip: "\u6CF3\u6C60\u522B\u5885\u7A0E\u6536\u4E30\u539A\u4E14\u81EA\u5E26 +4 \u5468\u8FB9\u5B9C\u5C45\u5149\u73AF\uFF0C\u7D27\u90BB\u6D77\u5CB8\u6216\u6E56\u6CCA\u5EFA\u9020\u8FD8\u80FD\u76F4\u63A5\u89E6\u53D1\u300C\u6EE8\u6C34\u6EA2\u4EF7\u300D\u5730\u4EF7\u52A0\u6210\uFF01"
    },
    commercial: {
      id: "commercial",
      cat: "zones",
      concept: "\u7B80\xB7\u96C5\u5404\u5E03\u65AF\u300C\u8857\u9053\u773C\u300D\u4E0E\u6DF7\u5408\u7528\u5730",
      en: "Eyes on the Street & Mixed-Use",
      city: "\u7EBD\u7EA6\u683C\u6797\u5A01\u6CBB\u6751 & \u53F0\u5317\u8857\u533A",
      summary: "\u57CE\u5E02\u5B66\u5BB6\u7B80\xB7\u96C5\u5404\u5E03\u65AF\u6307\u51FA\uFF1A\u6CBF\u8857\u5546\u94FA\u4E0E\u5168\u5929\u5019\u4EBA\u6D41\u5F62\u6210\u5929\u7136\u7684\u300C\u8857\u9053\u773C\u300D\uFF0C\u65E2\u80FD\u63D0\u5347\u793E\u533A\u6CBB\u5B89\uFF0C\u53C8\u80FD\u6FC0\u53D1\u672C\u5730\u6D88\u8D39\u6D3B\u529B\u3002",
      ruleTip: "\u5546\u4E1A\u8857\u7D27\u90BB\u4F4F\u5B85\u3001\u516C\u4EA4\u67A2\u7EBD\u4E0E\u5E7F\u573A\u65F6\u4EBA\u6D41\u6700\u65FA\uFF1B\u6CE8\u610F\u89C2\u5BDF\u9876\u90E8 R/C/I \u9700\u6C42\u6761\uFF0C\u907F\u514D\u76F2\u76EE\u8FC7\u91CF\u4FEE\u5EFA\u3002"
    },
    industrial: {
      id: "industrial",
      cat: "zones",
      concept: "\u90BB\u907F\u6548\u5E94\u4E0E\u300C\u4EA7\u57CE\u878D\u5408\u300D\u8F6C\u578B",
      en: "NIMBY & Post-Industrial Innovation",
      city: "\u5FB7\u56FD\u9C81\u5C14\u533A\u8F6C\u578B & \u6DF1\u5733\u5357\u5C71",
      summary: "\u4F20\u7EDF\u5DE5\u5382\u56E0\u70DF\u5C18\u566A\u97F3\u5F15\u53D1\u5C45\u6C11\u62B5\u89E6\uFF08\u90BB\u907F\u6548\u5E94 NIMBY\uFF09\uFF0C\u5FC5\u987B\u4E0E\u5C45\u4F4F\u533A\u9694\u5F00\uFF1B\u5F15\u5165\u9AD8\u6821\u79D1\u7814\u540E\uFF0C\u8001\u5DE5\u4E1A\u533A\u53EF\u8715\u53D8\u4E3A\u96F6\u78B3\u79D1\u521B\u8D70\u5ECA\u3002",
      ruleTip: "\u65E9\u671F\u8FDC\u79BB\u4F4F\u5B85\u5E76\u53EF\u4E3A\u4EA7\u4E1A\u56ED\u300C\u5B89\u88C5\u73AF\u4FDD\u6EE4\u7F51\u300D\u51CF\u6C61 40%\uFF1B\u5EFA\u7406\u5DE5\u5B66\u9662\u540E\u66F4\u4F1A\u81EA\u52A8\u5347\u7EA7\u4E3A\u7EFF\u8272\u79D1\u521B\u8C37\uFF0C\u4EA7\u7A0E +28%\uFF01"
    },
    wind_turbine: {
      id: "wind_turbine",
      cat: "utilities",
      concept: "\u98CE\u9053\u9009\u5740\u4E0E\u96F6\u78B3\u5206\u5E03\u5F0F\u7535\u7F51",
      en: "Renewable Microgrid & Wind Corridors",
      city: "\u4E39\u9EA6\u54E5\u672C\u54C8\u6839 \xB7 \u96F6\u78B3\u98CE\u7535\u57CE",
      summary: "\u98CE\u529B\u53D1\u7535\u5B8C\u5168\u96F6\u78B3\u6392\u653E\uFF0C\u4E0E\u57CE\u5E02\u6CBF\u6D77\u98CE\u5ECA\u7ED3\u5408\u53EF\u4E3A\u793E\u533A\u5C31\u8FD1\u4F9B\u7535\uFF1B\u591A\u5EA7\u5206\u5E03\u5F0F\u6E05\u6D01\u7535\u6E90\u8FD8\u80FD\u63D0\u5347\u57CE\u5E02\u7535\u7F51\u6297\u707E\u97E7\u6027\u3002",
      ruleTip: "\u96F6\u6C61\u67D3\u8D77\u6B65\u9996\u9009\uFF01\u5F53\u5168\u57CE\u6E05\u6D01\u80FD\u6E90\uFF08\u98CE\u7535+\u5149\u4F0F+\u805A\u53D8\uFF09\u5360\u6BD4\u8FBE\u5230 60% \u65F6\uFF0C\u81EA\u52A8\u6FC0\u6D3B\u300C\u78B3\u4E2D\u548C\u793A\u8303\u57CE\u300D\u5168\u57CE\u52A0\u6210\u3002"
    },
    substation: {
      id: "substation",
      cat: "utilities",
      concept: "\u667A\u80FD\u914D\u7535\u7F51\u4E0E\u533A\u57DF\u964D\u635F\u7A33\u538B",
      en: "Smart Grid Substations & Load Balancing",
      city: "\u4E1C\u4EAC\u7535\u7F51 & \u745E\u58EB\u82CF\u9ECE\u4E16\u914D\u7535\u73AF\u7F51",
      summary: "\u9AD8\u538B\u53D8\u7535\u7AD9\u5C06\u8FDC\u8DDD\u79BB\u8F93\u7535\u5B89\u5168\u964D\u538B\u5E76\u5206\u914D\u5230\u5546\u5708\u4E0E\u5DE5\u4E1A\u533A\uFF0C\u6781\u5927\u51CF\u5C11\u7EBF\u8DEF\u7535\u538B\u8870\u51CF\uFF0C\u662F\u9AD8\u5BC6\u5EA6\u5927\u90FD\u4F1A\u6C38\u4E0D\u65AD\u7535\u7684\u9690\u5F62\u9AA8\u67B6\u3002",
      ruleTip: "\u5EFA\u5728\u5546\u4E1A\u8857\u4E0E\u4EA7\u4E1A\u56ED\u9644\u8FD1\uFF0C\u4E0D\u4EC5\u63D0\u4F9B +75 MW \u96F6\u78B3\u4F9B\u7535\uFF0C\u66F4\u4EE4\u534A\u5F84 3.8 \u683C\u5185\u5546\u5DE5\u7A0E\u6536\u989D\u5916\u63D0\u5347 +10%\uFF01"
    },
    solar_plant: {
      id: "solar_plant",
      cat: "utilities",
      concept: "\u57CE\u5E02\u5149\u4F0F\u4E0E\u300C\u9E2D\u5B50\u66F2\u7EBF\u300D\u8C03\u5CF0",
      en: "Solar Photovoltaics & Peak Shaving",
      city: "\u6FB3\u5927\u5229\u4E9A\u963F\u5FB7\u83B1\u5FB7 \xB7 \u5149\u4F0F\u7535\u7F51",
      summary: "\u5149\u4F0F\u7535\u7AD9\u5728\u65E5\u7167\u9AD8\u5CF0\u8F93\u51FA\u5DE8\u91CF\u7EFF\u7535\uFF0C\u6709\u6548\u524A\u51CF\u767D\u5929\u7A7A\u8C03\u7528\u7535\u5CF0\u503C\uFF1B\u642D\u914D\u667A\u80FD\u5FAE\u7535\u7F51\u4E0E\u50A8\u80FD\u53EF\u5316\u89E3\u508D\u665A\u8D1F\u8377\u9AA4\u5347\u7684\u300C\u9E2D\u5B50\u66F2\u7EBF\u300D\u3002",
      ruleTip: "Lv.2 \u4E3B\u529B\u96F6\u78B3\u7535\u6E90\uFF08+105 MW\uFF09\uFF0C\u7528\u6765\u9010\u6B65\u66FF\u6362\u9AD8\u6C61\u67D3\u706B\u7535\u5382\uFF0C\u51B2\u523A\u4E94\u7EF4\u751F\u6001 S \u7EA7\u8BC4\u7EA7\uFF01"
    },
    power_plant: {
      id: "power_plant",
      cat: "utilities",
      concept: "\u706B\u7535\u4E0B\u98CE\u5411\u5E03\u5C40\u4E0E\u80FD\u6E90\u8F6C\u578B",
      en: "Downwind Siting & Coal Phase-Out",
      city: "\u4F26\u6566 \xB7 \u4ECE\u96FE\u90FD\u5230\u6E05\u6D01\u80FD\u6E90\u8F6C\u578B",
      summary: "\u5DE5\u4E1A\u5316\u65E9\u671F\u706B\u529B\u53D1\u7535\u63D0\u4F9B\u4E86\u5EC9\u4EF7\u6F8E\u6E43\u7684\u7535\u529B\uFF0C\u4F46\u9897\u7C92\u7269\u6392\u653E\u5FC5\u987B\u4E25\u683C\u5E03\u7F6E\u5728\u57CE\u5E02\u4E0B\u98CE\u5411\u4E0E\u9694\u79BB\u5E26\u5916\uFF0C\u5E76\u968F\u57CE\u5E02\u5BCC\u88D5\u9010\u6B65\u53BB\u7164\u5316\u3002",
      ruleTip: "\u6027\u4EF7\u6BD4\u6781\u9AD8\uFF08+175 MW\uFF09\uFF0C\u52A1\u5FC5\u5EFA\u5728\u5730\u56FE\u8FB9\u7F18\u5E76\u7528\u516C\u56ED/\u6797\u836B\u9053\u505A\u7EFF\u80BA\u9694\u79BB\uFF0C\u4E2D\u540E\u671F\u4EE5\u5149\u4F0F/\u805A\u53D8\u66FF\u6362\u62FF\u4F4E\u78B3\u5956\u52B1\u3002"
    },
    fusion_dome: {
      id: "fusion_dome",
      cat: "utilities",
      concept: "\u4E0B\u4E00\u4EE3\u96F6\u78B3\u805A\u53D8\u80FD\u6E90\u4E0E\u50A8\u80FD\u77E9\u9635",
      en: "Clean Fusion Energy & Grid-Scale Storage",
      city: "\u6CD5\u56FD ITER \u56FD\u9645\u70ED\u6838\u805A\u53D8\u793A\u8303\u57CE",
      summary: "\u6E05\u6D01\u805A\u53D8\u80FD\u6E90\u7ED3\u5408\u53CC\u7403\u50A8\u80FD\u7CFB\u7EDF\u53EF\u5168\u5929\u5019\u7A33\u5B9A\u8F93\u51FA\u6D77\u91CF\u96F6\u78B3\u7535\u529B\uFF0C\u5F7B\u5E95\u544A\u522B\u5316\u77F3\u71C3\u6599\u96FE\u973E\uFF0C\u662F\u8D85\u5927\u578B\u56FD\u9645\u540D\u57CE\u7684\u80FD\u6E90\u7EC8\u6781\u65B9\u6848\u3002",
      ruleTip: "\u5355\u5EA7\u8F93\u51FA +320 MW \u96F6\u78B3\u7535\u529B\u5E76\u5E26\u6765\u5168\u57CE +3 \u5E78\u798F\uFF0C\u8F7B\u677E\u6EE1\u8DB3 20\xD720 \u6EE1\u7248\u56FE\u5927\u90FD\u4F1A\u7684\u5168\u90E8\u7528\u7535\u9700\u6C42\uFF01"
    },
    water_tower: {
      id: "water_tower",
      cat: "utilities",
      concept: "\u9AD8\u67B6\u91CD\u529B\u4F9B\u6C34\u4E0E\u6C34\u538B\u5E73\u8861",
      en: "Hydrostatic Gravity Water Towers",
      city: "\u7EBD\u7EA6\u66FC\u54C8\u987F \xB7 \u7ECF\u5178\u5C4B\u9876\u6C34\u5854\u7FA4",
      summary: "\u6C34\u5854\u5229\u7528\u9AD8\u5EA6\u52BF\u80FD\u9760\u91CD\u529B\u7A33\u5B9A\u7EF4\u6301\u81EA\u6765\u6C34\u7BA1\u7F51\u6C34\u538B\uFF1A\u591C\u95F4\u4F4E\u8C37\u84C4\u6C34\u3001\u65E9\u665A\u9AD8\u5CF0\u8865\u538B\uFF0C\u5373\u4F7F\u77ED\u65F6\u505C\u7535\u4E5F\u80FD\u4FDD\u969C\u5C45\u6C11\u4E0E\u6D88\u9632\u7528\u6C34\u3002",
      ruleTip: "\u65E0\u9700\u4E34\u6C34\u5373\u53EF\u7A33\u5B9A\u4F9B\u6C34 +64 kL\uFF0C\u662F\u8D77\u6B65\u9636\u6BB5\u5FEB\u901F\u4FDD\u969C\u5168\u57CE\u6C34\u538B\u7684\u53EF\u9760\u57FA\u77F3\u3002"
    },
    water_pump: {
      id: "water_pump",
      cat: "utilities",
      concept: "\u6D77\u7EF5\u57CE\u5E02\u4E0E\u4E0A\u6E38\u6C34\u6E90\u5730\u4FDD\u62A4",
      en: "Sponge City & Upstream Water Intake",
      city: "\u6DF1\u5733 & \u6B66\u6C49 \xB7 \u6D77\u7EF5\u57CE\u5E02\u793A\u8303\u533A",
      summary: "\u73B0\u4EE3\u5316\u6C34\u5382\u4F18\u5148\u5E03\u5C40\u5728\u6E05\u6D01\u6CB3\u6E56\u5CB8\u7EBF\uFF0C\u901A\u8FC7\u751F\u6001\u6E7F\u5730\u8FC7\u6EE4\u96E8\u6C34\u518D\u56DE\u8865\u6C34\u6E90\uFF08\u6D77\u7EF5\u57CE\u5E02\u7406\u5FF5\uFF09\uFF0C\u5927\u5E45\u964D\u4F4E\u957F\u8DDD\u79BB\u62BD\u6C34\u80FD\u8017\u3002",
      ruleTip: "\u7D27\u90BB\u6CB3\u6D41\u6216\u6D77\u6E7E\u6C34\u57DF\u5EFA\u9020\u65F6\uFF0C\u7ACB\u523B\u89E6\u53D1\u300C\u6EE8\u6C34\u6D77\u7EF5\u53D6\u6C34\u300D\u989D\u5916\u589E\u4EA7 +45 kL\uFF08\u603B\u8BA1 190 kL\uFF09\uFF01"
    },
    water_plant: {
      id: "water_plant",
      cat: "utilities",
      concept: "\u95ED\u73AF\u6C34\u52A1\u51C0\u5316\u4E0E\u65B0\u751F\u6C34\u56DE\u7528",
      en: "Closed-Loop Water Reclamation (NEWater)",
      city: "\u65B0\u52A0\u5761\u65B0\u751F\u6C34\u5382 & \u54E5\u672C\u54C8\u6839\u6C34\u52A1\u73AF\u7F51",
      summary: "\u5927\u578B\u591A\u7F50\u7EFC\u5408\u6C34\u5382\u901A\u8FC7\u819C\u8FC7\u6EE4\u4E0E\u7D2B\u5916\u6D88\u6BD2\u628A\u57CE\u5E02\u4E2D\u6C34\u51C0\u5316\u4E3A\u9AD8\u7EAF\u5EA6\u518D\u751F\u6C34\u5FAA\u73AF\u5229\u7528\uFF0C\u5927\u5E45\u51CF\u5C11\u6C61\u6C34\u6392\u6D77\u5E76\u6539\u5584\u5468\u8FB9\u751F\u6001\u7A7A\u6C14\u3002",
      ruleTip: "\u63D0\u4F9B +260 kL \u5DE8\u91CF\u4F9B\u6C34\uFF08\u4E34\u6C34\u9AD8\u8FBE 320 kL\uFF09\uFF0C\u8FD8\u81EA\u5E26 3.2 \u683C\u6C61\u67D3\u51C0\u5316\u6548\u679C\uFF0C\u662F\u4E2D\u540E\u671F\u6C34\u52A1\u4E2D\u67A2\uFF01"
    },
    fire_station: {
      id: "fire_station",
      cat: "services",
      concept: "\u6D88\u9632\u300C\u9EC4\u91D1 5 \u5206\u949F\u300D\u54CD\u5E94\u7B49\u65F6\u5708",
      en: "Golden 5-Minute Fire Isochrone",
      city: "\u73B0\u4EE3\u90FD\u5E02\u6D88\u9632\u7F51\u683C\u6807\u51C6",
      summary: "\u5EFA\u7B51\u8D77\u706B\u540E 5 \u5206\u949F\u5185\u662F\u6251\u6551\u9EC4\u91D1\u671F\uFF0C\u56E0\u6B64\u73B0\u4EE3\u57CE\u5E02\u89C4\u5212\u8981\u6C42\u6D88\u9632\u7AD9\u6309\u670D\u52A1\u534A\u5F84\u5448\u7F51\u683C\u5747\u5E03\uFF0C\u786E\u4FDD\u4EFB\u610F\u8857\u533A 5 \u5206\u949F\u5185\u5230\u573A\u3002",
      ruleTip: "\u8986\u76D6\u534A\u5F84 4.2 \u683C\uFF0C\u4E14\u62E5\u6709\u6D88\u9632\u5C40\u540E\u9047\u5230\u5DE5\u4E1A\u706B\u60C5\u8BF7\u613F\u65F6\u80FD\u5316\u9669\u4E3A\u5937\u53CD\u8D5A\u5956\u52B1\uFF01"
    },
    police_station: {
      id: "police_station",
      cat: "services",
      concept: "CPTED \u73AF\u5883\u9884\u9632\u72AF\u7F6A\u8BBE\u8BA1",
      en: "Crime Prevention Through Environmental Design",
      city: "\u65B0\u52A0\u5761 \xB7 \u793E\u533A\u8B66\u653F\u4E0E\u5B89\u5168\u8857\u533A",
      summary: "\u9AD8\u6548\u8B66\u52A1\u7F51\u70B9\u914D\u5408\u660E\u4EAE\u8857\u706F\u3001\u5F00\u653E\u5E7F\u573A\u4E0E\u6E05\u6670\u89C6\u7EBF\uFF08CPTED \u7406\u8BBA\uFF09\uFF0C\u80FD\u4ECE\u6E90\u5934\u5927\u5E45\u964D\u4F4E\u72AF\u7F6A\u7387\u5E76\u589E\u5F3A\u5546\u4E1A\u4E0E\u5C45\u6C11\u6295\u8D44\u4FE1\u5FC3\u3002",
      ruleTip: "\u4F4F\u5B85\u4E0E\u5546\u4E1A\u51B2\u523A Lv.3 \u6469\u5929\u697C\u7684\u5173\u952E\u516C\u5171\u670D\u52A1\u4E4B\u4E00\uFF0C\u5EFA\u8BAE\u653E\u5728\u6838\u5FC3\u5546\u5708\u4E0E\u4F4F\u5B85\u4EA4\u754C\u5904\u3002"
    },
    hospital: {
      id: "hospital",
      cat: "services",
      concept: "\u5206\u7EA7\u8BCA\u7597\u4E0E\u7A7A\u4E2D\u300C\u9EC4\u91D1\u4E00\u5C0F\u65F6\u300D",
      en: "Healthcare Accessibility & Helipad Golden Hour",
      city: "\u745E\u58EB\u82CF\u9ECE\u4E16 \xB7 10\u5206\u949F\u5E94\u6025\u533B\u7597\u7F51",
      summary: "\u5927\u578B\u533B\u7597\u4E2D\u5FC3\u9009\u5740\u5728\u4EA4\u901A\u5E72\u9053\u65C1\u5E76\u914D\u5907\u697C\u9876\u505C\u673A\u576A\uFF0C\u53EF\u6253\u901A\u5371\u91CD\u6025\u6551\u300C\u9EC4\u91D1\u4E00\u5C0F\u65F6\u300D\uFF0C\u6781\u5927\u63D0\u9AD8\u57CE\u5E02\u9884\u671F\u5BFF\u547D\u4E0E\u6297\u707E\u97E7\u6027\u3002",
      ruleTip: "\u62E5\u6709 4.6 \u683C\u8D85\u5927\u8986\u76D6\u534A\u5F84\u4E0E +13 \u5E78\u798F\u52A0\u6210\uFF0C\u8FD8\u80FD\u5728\u5F3A\u964D\u96E8\u5E94\u6025\u4E8B\u4EF6\u4E2D\u4FDD\u62A4\u5E02\u6C11\u5B89\u5168\u3002"
    },
    school: {
      id: "school",
      cat: "services",
      concept: "\u4F69\u91CC\u300C\u90BB\u91CC\u5355\u4F4D\u300D\u793E\u533A\u7406\u8BBA",
      en: "Clarence Perry\u2019s Neighborhood Unit",
      city: "\u82F1\u56FD\u82B1\u56ED\u57CE & \u73B0\u4EE3\u5B66\u533A\u89C4\u5212",
      summary: "\u89C4\u5212\u5927\u5E08\u4F69\u91CC\u63D0\u51FA\u4EE5\u4E00\u6240\u5C0F\u5B66\u6B65\u884C 5\u201310 \u5206\u949F\u53EF\u8FBE\u8303\u56F4\u754C\u5B9A\u4E00\u4E2A\u300C\u90BB\u91CC\u5355\u4F4D\u300D\uFF0C\u4E3B\u5E72\u9053\u7ED5\u884C\u5916\u56F4\uFF0C\u4FDD\u969C\u5B69\u7AE5\u5B89\u5168\u6B65\u884C\u4E0A\u5B66\u3002",
      ruleTip: "\u5EFA\u5728\u4F4F\u5B85\u793E\u533A\u4E2D\u5FC3\u4E0D\u4EC5\u663E\u8457\u62AC\u5347\u5730\u4EF7\uFF0C\u8FD8\u80FD\u4E3A\u5468\u8FB9\u5546\u4E1A\u5E26\u6765 +14% \u9AD8\u7D20\u8D28\u4EBA\u624D\u6D88\u8D39\u52A0\u6210\u3002"
    },
    university: {
      id: "university",
      cat: "services",
      concept: "\u951A\u5B9A\u673A\u6784\u4E0E\u7845\u8C37\u300C\u521B\u65B0\u96C6\u7FA4\u300D",
      en: "Anchor Institutions & Innovation Clusters",
      city: "\u65E7\u91D1\u5C71\u6E7E\u533A\uFF08\u65AF\u5766\u798F\uFF09 & \u6CE2\u58EB\u987F",
      summary: "\u7814\u7A76\u578B\u5927\u5B66\u662F\u57CE\u5E02\u7684\u300C\u521B\u65B0\u951A\u70B9\u300D\uFF1A\u6E90\u6E90\u4E0D\u65AD\u8F93\u9001\u5DE5\u7A0B\u5E08\u4E0E\u521B\u4E1A\u56E2\u961F\uFF0C\u628A\u5468\u8FB9\u4F20\u7EDF\u5236\u9020\u4E1A\u5347\u7EA7\u4E3A\u4F4E\u6C61\u67D3\u3001\u9AD8\u9644\u52A0\u503C\u7684\u79D1\u521B\u8D70\u5ECA\u3002",
      ruleTip: "\u5EFA\u9020\u7406\u5DE5\u5B66\u9662\u53EF\u4EE4\u5168\u57CE\u4EA7\u4E1A\u56ED\u81EA\u52A8\u8F6C\u578B\u4E3A\u300C\u751F\u6001\u79D1\u521B\u8C37\u300D\uFF08\u6C61\u67D3 -72%\u3001\u7A0E\u6536 +28%\uFF09\uFF0C\u7ACB\u7AFF\u89C1\u5F71\uFF01"
    },
    park: {
      id: "park",
      cat: "leisure",
      concept: "\u300C\u4E2D\u592E\u516C\u56ED\u6548\u5E94\u300D\u4E0E\u7EFF\u80BA\u6EA2\u4EF7",
      en: "Central Park Effect & Green Premium",
      city: "\u7EBD\u7EA6\u4E2D\u592E\u516C\u56ED & \u6210\u90FD\u516C\u56ED\u57CE\u5E02",
      summary: "\u5B9E\u8BC1\u7814\u7A76\u8868\u660E\uFF0C\u516C\u56ED\u5468\u8FB9 300 \u7C73\u5185\u4F4F\u5B85\u5730\u4EF7\u5E73\u5747\u6EA2\u4EF7 10\u201320%\uFF0C\u690D\u88AB\u8FD8\u80FD\u5438\u9644 PM2.5\u3001\u84C4\u6EDE\u66B4\u96E8\u5F84\u6D41\u5E76\u663E\u8457\u964D\u4F4E\u5C45\u6C11\u7126\u8651\u3002",
      ruleTip: "\u5C06\u516C\u56ED\u63D2\u5728\u4EA7\u4E1A\u56ED\u4E0E\u4F4F\u5B85\u4E4B\u95F4\u53EF\u89E6\u53D1\u300C\u7EFF\u80BA\u9694\u79BB\u5E26\u300D\u5F3A\u529B\u5438\u6C61\uFF0C\u540C\u65F6\u52A9\u529B\u5468\u8FB9\u4F4F\u5B85\u5FEB\u901F\u8FDB\u5316 Lv.3\u3002"
    },
    plaza: {
      id: "plaza",
      cat: "leisure",
      concept: "\u57CE\u5E02\u300C\u7B2C\u4E09\u7A7A\u95F4\u300D\u4E0E\u516C\u5171\u5BA2\u5385",
      en: "Ray Oldenburg\u2019s Third Place",
      city: "\u610F\u5927\u5229\u9521\u8036\u7EB3\u8D1D\u58F3\u5E7F\u573A & \u58A8\u5C14\u672C\u8054\u90A6\u5E7F\u573A",
      summary: "\u5728\u5BB6\u5EAD\uFF08\u7B2C\u4E00\u7A7A\u95F4\uFF09\u4E0E\u804C\u573A\uFF08\u7B2C\u4E8C\u7A7A\u95F4\uFF09\u4E4B\u5916\uFF0C\u514D\u8D39\u5F00\u653E\u7684\u5E02\u6C11\u5E7F\u573A\u662F\u4FC3\u8FDB\u964C\u751F\u4EBA\u4EA4\u6D41\u3001\u827A\u672F\u5C55\u6F14\u4E0E\u591C\u95F4\u6D88\u8D39\u7684\u300C\u57CE\u5E02\u5BA2\u5385\u300D\u3002",
      ruleTip: "\u5E02\u6C11\u5E7F\u573A\u81EA\u5E26\u6587\u65C5\u65E5\u6536\u5165\u4E0E\u9AD8\u989D\u5730\u4EF7\u62C9\u5347\uFF0C\u5E76\u652F\u6301\u70B9\u51FB\u300C\u4E3E\u529E\u5E02\u6C11\u76DB\u4F1A\u300D\u77AC\u95F4\u70B9\u71C3\u5168\u57CE\u5E78\u798F\uFF01"
    },
    water_park: {
      id: "water_park",
      cat: "leisure",
      concept: "\u4EB2\u6C34\u6587\u65C5\u7ECF\u6D4E\u4E0E\u5FAE\u6C14\u5019\u964D\u6E29",
      en: "Waterfront Leisure & Evaporative Cooling",
      city: "\u65B0\u52A0\u5761\u5723\u6DD8\u6C99 & \u8FEA\u62DC\u4E9A\u7279\u5170\u8482\u65AF\u6C34\u4E16\u754C",
      summary: "\u5927\u578B\u4EB2\u6C34\u6E38\u4E50\u8BBE\u65BD\u5C06\u6C34\u4F53\u84B8\u817E\u964D\u6E29\u4E0E\u5BB6\u5EAD\u5EA6\u5047\u7ECF\u6D4E\u7ED3\u5408\uFF0C\u4E0D\u4EC5\u663E\u8457\u7F13\u89E3\u90FD\u5E02\u590F\u5B63\u70ED\u5C9B\uFF0C\u8FD8\u6210\u4E3A\u62C9\u52A8\u5468\u8FB9\u5546\u5708\u591C\u95F4\u6D88\u8D39\u7684\u6D3B\u529B\u5F15\u64CE\u3002",
      ruleTip: "\u9AD8\u8FBE +16 \u5468\u8FB9\u5E78\u798F\u4E0E $62/\u65E5\u6587\u65C5\u6536\u5165\uFF08\u4E34\u6C34 +18%\uFF09\uFF0C\u66F4\u652F\u6301\u70B9\u51FB\u300C\u4E3E\u529E\u5E02\u6C11\u76DB\u4F1A\u300D\u5F15\u7206\u65C5\u6E38\u70ED\u6F6E\uFF01"
    },
    sports_arena: {
      id: "sports_arena",
      cat: "leisure",
      concept: "\u793E\u533A\u4F53\u80B2\u7C07\u7FA4\u4E0E\u5168\u6C11\u5065\u5EB7\u57CE\u5E02",
      en: "Active Cities & Community Sports Hubs",
      city: "\u58A8\u5C14\u672C\u5965\u6797\u5339\u514B\u516C\u56ED\u7F51\u7403\u4E2D\u5FC3",
      summary: "\u76F8\u6BD4\u8D85\u5927\u5355\u4E00\u4F53\u80B2\u573A\uFF0C\u4E2D\u89C4\u6A21\u591A\u7528\u9014\u7ADE\u6280\u573A\u66F4\u8D34\u8FD1\u65E5\u5E38\u793E\u533A\u751F\u6D3B\uFF0C\u7F51\u7403\u3001\u6E38\u6CF3\u4E0E\u5BA4\u5185\u8D5B\u4E8B\u5468\u5468\u4E0D\u65AD\uFF0C\u7EF4\u62A4\u6210\u672C\u53EF\u63A7\u4E14\u573A\u9986\u5229\u7528\u7387\u6781\u9AD8\u3002",
      ruleTip: "\u8986\u76D6 4.2 \u683C\u7684\u9AD8\u6027\u4EF7\u6BD4\u6587\u4F53\u573A\u9986\uFF0C\u65E5\u521B\u6587\u65C5 +$68 \u4E14\u540C\u6837\u652F\u6301\u4E00\u952E\u300C\u4E3E\u529E\u57CE\u5E02\u76DB\u4F1A\u300D\uFF01"
    },
    stadium: {
      id: "stadium",
      cat: "leisure",
      concept: "\u5927\u578B\u573A\u9986\u8D5B\u540E\u5229\u7528\u4E0E\u907F\u5F00\u300C\u767D\u8C61\u6548\u5E94\u300D",
      en: "Mega-Event Legacy & Avoiding White Elephants",
      city: "\u4F26\u6566\u4F0A\u4E3D\u838E\u767D\u5973\u738B\u5965\u6797\u5339\u514B\u516C\u56ED",
      summary: "\u5982\u679C\u5927\u578B\u4F53\u80B2\u573A\u53EA\u5728\u8D5B\u4E8B\u671F\u95F4\u5F00\u653E\uFF0C\u9AD8\u989D\u7EF4\u62A4\u8D39\u4F1A\u4EE4\u5B83\u6CA6\u4E3A\u300C\u767D\u8C61\u300D\uFF1B\u901A\u8FC7\u5E38\u6001\u5316\u6F14\u5531\u4F1A\u3001\u5168\u6C11\u5065\u8EAB\u4E0E\u6587\u65C5\u5546\u5708\u8054\u52A8\u624D\u80FD\u6301\u7EED\u9020\u8840\u3002",
      ruleTip: "\u4F53\u80B2\u4E2D\u5FC3\u7EF4\u62A4\u8D39\u8F83\u9AD8\uFF0C\u642D\u914D\u300C\u661F\u5149\u591C\u7ECF\u6D4E\u300D\u6CD5\u4EE4\u4E0E\u5B9A\u671F\u70B9\u51FB\u300C\u4E3E\u529E\u57CE\u5E02\u76DB\u4F1A\u300D\u53EF\u5B9E\u73B0\u6587\u65C5\u5927\u4E30\u6536\uFF01"
    },
    city_hall: {
      id: "city_hall",
      cat: "landmarks",
      concept: "\u970D\u534E\u5FB7\u300C\u7530\u56ED\u57CE\u5E02\u300D\u4E0E\u57CE\u5E02\u603B\u89C4",
      en: "Garden City Movement & Master Planning",
      city: "\u82F1\u56FD\u83B1\u5947\u6C83\u601D & \u73B0\u4EE3\u591A\u4E2D\u5FC3\u90FD\u5E02",
      summary: "\u73B0\u4EE3\u57CE\u5E02\u89C4\u5212\u59CB\u4E8E\u5BF9\u5DE5\u4E1A\u6C61\u67D3\u7684\u53CD\u601D\uFF1A\u901A\u8FC7\u660E\u786E\u529F\u80FD\u5206\u533A\u3001\u516C\u5171\u8D22\u653F\u9884\u7B97\u3001\u7A0E\u6536\u6760\u6746\u4E0E\u516C\u4F17\u542C\u8BC1\uFF0C\u8BA9\u7E41\u8363\u4E0E\u5B9C\u5C45\u957F\u671F\u5E73\u8861\u3002",
      ruleTip: "\u5347\u7EA7\u5E02\u653F\u5385\u53EF\u89E3\u9501\u53E4\u5178\u5E02\u653F\u5927\u53A6\u4E0E\u938F\u91D1\u8BAE\u653F\u5385\u5916\u89C2\uFF0C\u5E76\u5927\u5E45\u63D0\u5347\u6BCF\u65E5\u8D22\u653F\u62E8\u6B3E\u4E0E\u5E94\u6025\u6C34\u7535\u50A8\u5907\u3002"
    },
    aquarium: {
      id: "aquarium",
      cat: "landmarks",
      concept: "\u300C\u6BD5\u5C14\u5DF4\u9102\u6548\u5E94\u300D\u4E0E\u6EE8\u6C34\u6587\u5316\u5730\u6807",
      en: "The Bilbao Effect & Cultural Waterfronts",
      city: "\u5927\u962A\u6D77\u6E38\u9986 & \u897F\u73ED\u7259\u74E6\u4F26\u897F\u4E9A\u827A\u672F\u79D1\u5B66\u57CE",
      summary: "\u4E00\u5EA7\u6781\u5177\u5EFA\u7B51\u7F8E\u5B66\u7684\u6EE8\u6C34\u6587\u5316\u5C55\u9986\u80FD\u5F7B\u5E95\u91CD\u5851\u6574\u5EA7\u57CE\u5E02\u7684\u56FD\u9645\u5F62\u8C61\u4E0E\u65C5\u6E38\u5438\u5F15\u529B\uFF0C\u517C\u5177\u9752\u5C11\u5E74\u6D77\u6D0B\u79D1\u666E\u6559\u80B2\u4E0E\u6587\u65C5\u632F\u5174\u53CC\u91CD\u4F7F\u547D\u3002",
      ruleTip: "Lv.1 \u5373\u53EF\u5EFA\u9020\u7684\u9996\u5EA7\u57CE\u5E02\u5730\u6807\uFF01\u517C\u5177 4.4 \u683C\u6559\u80B2\u8986\u76D6\u4E0E\u5168\u57CE +5 \u5E78\u798F\uFF0C\u7D27\u90BB\u6C34\u5CB8\u5EFA\u9020\u6587\u65C5\u6536\u76CA +18%\uFF01"
    },
    grand_hotel: {
      id: "grand_hotel",
      cat: "landmarks",
      concept: "\u5929\u9645\u7EBF\u95E8\u6237\u4E0E\u56FD\u9645\u4F1A\u5C55\u5546\u65C5\u7ECF\u6D4E",
      en: "Gateway Towers & MICE Hospitality Economy",
      city: "\u65B0\u52A0\u5761\u6EE8\u6D77\u6E7E\u91D1\u6C99 & \u8FEA\u62DC\u5E06\u8239\u9152\u5E97",
      summary: "\u6807\u5FD7\u6027\u8C6A\u534E\u5929\u9645\u9152\u5E97\u662F\u56FD\u9645\u4F1A\u8BAE\u3001\u5546\u65C5\u8003\u5BDF\u4E0E\u9AD8\u7AEF\u5EA6\u5047\u7684\u627F\u63A5\u67A2\u7EBD\uFF0C\u5176\u5916\u6EA2\u6D88\u8D39\u53EF\u76F4\u63A5\u5E26\u52A8\u5468\u56F4 500 \u7C73\u5185\u96F6\u552E\u3001\u9910\u996E\u4E0E\u5730\u4EF7\u98DE\u8DC3\u3002",
      ruleTip: "\u5E26\u6765\u5168\u57CE +7 \u5E78\u798F\u4E0E\u6BCF\u65E5 +$155 \u9AD8\u989D\u6587\u65C5\u521B\u6536\uFF0C\u653E\u5728\u5546\u4E1A CBD \u6216\u6EE8\u6D77\u534A\u5C9B\u65C1\u53EF\u6253\u9020\u9707\u64BC\u5929\u9645\u7EBF\uFF01"
    },
    tower: {
      id: "tower",
      cat: "landmarks",
      concept: "\u51EF\u6587\xB7\u6797\u5947\u300A\u57CE\u5E02\u610F\u8C61\u300B\u4E0E\u5730\u6807\u951A\u70B9",
      en: "Kevin Lynch\u2019s Five Elements: Landmarks",
      city: "\u4E1C\u4EAC\u6674\u7A7A\u5854 & \u4E0A\u6D77\u4E1C\u65B9\u660E\u73E0",
      summary: "\u89C4\u5212\u5927\u5E08\u51EF\u6587\xB7\u6797\u5947\u63D0\u51FA\u57CE\u5E02\u7531\u9053\u8DEF\u3001\u8FB9\u754C\u3001\u533A\u57DF\u3001\u8282\u70B9\u4E0E\u300C\u5730\u6807\u300D\u4E94\u8981\u7D20\u6784\u6210\uFF1B\u9C9C\u660E\u7684\u5929\u9645\u7EBF\u5730\u6807\u8D4B\u4E88\u57CE\u5E02\u65B9\u5411\u611F\u4E0E\u6587\u5316\u540D\u7247\u3002",
      ruleTip: "\u5168\u57CE\u72EC\u4E00\u65E0\u4E8C\u7684\u6469\u5929\u5947\u89C2\uFF0C\u5E26\u6765 +11 \u5168\u57CE\u5E78\u798F\u4E0E\u6BCF\u65E5\u5DE8\u989D\u89C2\u5149\u65C5\u6E38\u521B\u6536\uFF0C\u662F\u664B\u5347\u56FD\u9645\u540D\u57CE\u7684\u5173\u952E\uFF01"
    },
    central_park: {
      id: "central_park",
      cat: "landmarks",
      concept: "\u751F\u6001\u7EFF\u6954\u4E0E\u4EB2\u751F\u7269\u57CE\u5E02\u8BBE\u8BA1",
      en: "Biophilic Cities & Ecological Corridors",
      city: "\u65B0\u52A0\u5761\u6EE8\u6D77\u6E7E\u82B1\u56ED\uFF08\u4E91\u96FE\u6797\uFF09",
      summary: "\u4EB2\u751F\u7269\u57CE\u5E02\u5C06\u70ED\u5E26\u751F\u6001\u6E29\u5BA4\u3001\u96E8\u6C34\u5FAA\u73AF\u4E0E\u5782\u76F4\u68EE\u6797\u5D4C\u5165\u9AD8\u5BC6\u5EA6\u90FD\u5E02\u4E2D\u5FC3\uFF0C\u65E2\u4E3A\u5168\u57CE\u56FA\u78B3\u964D\u6C61\uFF0C\u53C8\u6210\u4E3A\u4EAB\u8A89\u5168\u7403\u7684\u751F\u6001\u6587\u65C5\u5730\u6807\u3002",
      ruleTip: "\u5168\u57CE\u964D\u6C61 -12\u3001\u5C40\u90E8\u5438\u6C61 -36\uFF0C\u4E0E\u9AD8\u5BC6\u5EA6\u4F4F\u5B85\u548C\u5546\u4E1A\u5B8C\u7F8E\u4E92\u8865\uFF0C\u8F7B\u677E\u51B2\u51FB\u4E94\u7EF4\u5168 S \u8BC4\u7EA7\uFF01"
    }
  };
  var KNOWLEDGE_ORDER = Object.keys(CITY_KNOWLEDGE);
  var URBAN_DISCOVERIES = [
    {
      id: "disc_nimby",
      title: "\u57CE\u5E02\u73B0\u8C61\uFF1A\u90BB\u907F\u6548\u5E94 (NIMBY)",
      short: "\u90BB\u907F\u6548\u5E94",
      reward: 120,
      color: "#F59E0B",
      tip: "\u5DE5\u4E1A/\u706B\u7535\u70DF\u5C18\u6CE2\u53CA\u4F4F\u5B85\uFF01\u73B0\u5B9E\u89C4\u5212\u9700\u5728\u4E24\u8005\u95F4\u5EFA\u516C\u56ED/\u6797\u836B\u9053\u4F5C\u300C\u7EFF\u80BA\u9694\u79BB\u5E26\u300D\u3002"
    },
    {
      id: "disc_greenbelt",
      title: "\u57CE\u89C4\u5999\u62DB\uFF1A\u7EFF\u80BA\u9694\u79BB\u5E26\u751F\u6548\uFF01",
      short: "\u7EFF\u80BA\u9694\u79BB",
      reward: 160,
      color: "#22C55E",
      tip: "\u7EFF\u5316\u5E26\u6210\u529F\u5438\u9644\u5468\u8FB9\u6C61\u67D3\uFF0C\u65E2\u62A4\u4F51\u5C45\u6C11\u5065\u5EB7\u53C8\u663E\u8457\u62AC\u5347\u793E\u533A\u5730\u4EF7\uFF01"
    },
    {
      id: "disc_15min",
      title: "\u57CE\u89C4\u5178\u8303\uFF1A15\u5206\u949F\u751F\u6D3B\u5708\u8FBE\u6210\uFF01",
      short: "15\u5206\u949F\u751F\u6D3B\u5708",
      reward: 220,
      color: "#10B981",
      tip: "\u4F4F\u5B85\u5468\u8FB9\u96C6\u9F50\u591A\u9879\u6B65\u884C\u53EF\u8FBE\u516C\u5171\u670D\u52A1\uFF0C\u5730\u4EF7 +15% \u4E14\u52A0\u901F\u8FC8\u5411 Lv.3\uFF01"
    },
    {
      id: "disc_tod",
      title: "\u57CE\u89C4\u5178\u8303\uFF1ATOD \u516C\u4EA4\u5BFC\u5411\u5546\u5708\uFF01",
      short: "TOD \u516C\u4EA4\u5BFC\u5411",
      reward: 200,
      color: "#38BDF8",
      tip: "\u516C\u4EA4\u67A2\u7EBD\u8D4B\u80FD\u5546\u4E1A\u8857\u5BA2\u6D41\u4E0E\u901A\u884C\u6548\u7387\uFF0C\u5546\u4E1A\u7A0E\u6536\u6700\u9AD8\u63D0\u5347 +22%\uFF01"
    },
    {
      id: "disc_sponge",
      title: "\u57CE\u89C4\u5999\u62DB\uFF1A\u6EE8\u6C34\u6D77\u7EF5\u53D6\u6C34\uFF01",
      short: "\u6D77\u7EF5\u57CE\u5E02\u53D6\u6C34",
      reward: 180,
      color: "#0EA5E9",
      tip: "\u6EE8\u6C34\u6CF5\u7AD9\u4E34\u6C34\u5E03\u5C40\u6FC0\u6D3B +45 kL \u751F\u6001\u589E\u4EA7\uFF0C\u4F53\u73B0\u6D77\u7EF5\u57CE\u5E02\u6C34\u8D44\u6E90\u5FAA\u73AF\u667A\u6167\u3002"
    },
    {
      id: "disc_innovation",
      title: "\u57CE\u89C4\u5178\u8303\uFF1A\u4EA7\u5B66\u7814\u79D1\u521B\u8D70\u5ECA\uFF01",
      short: "\u4EA7\u5B66\u7814\u79D1\u521B",
      reward: 260,
      color: "#A78BFA",
      tip: "\u7406\u5DE5\u5B66\u9662\u63A8\u52A8\u4EA7\u4E1A\u56ED\u5347\u7EA7\u4E3A\u96F6\u78B3\u79D1\u521B\u8C37\uFF0C\u6C61\u67D3\u9AA4\u964D 72% \u4E14\u7A0E\u6536 +28%\uFF01"
    },
    {
      id: "disc_cleangrid",
      title: "\u4F4E\u78B3\u91CC\u7A0B\u7891\uFF1A\u78B3\u4E2D\u548C\u6E05\u6D01\u7535\u7F51\uFF01",
      short: "\u78B3\u4E2D\u548C\u7535\u7F51",
      reward: 240,
      color: "#34D399",
      tip: "\u98CE\u7535\u4E0E\u5149\u4F0F\u5360\u6BD4\u7A81\u7834 60%\uFF0C\u5168\u57CE\u8363\u81BA\u4F4E\u78B3\u793A\u8303\u57CE\u5E76\u83B7\u751F\u6001\u5E78\u798F\u52A0\u6210\uFF01"
    },
    {
      id: "disc_landmark",
      title: "\u57CE\u5E02\u610F\u8C61\uFF1A\u5929\u9645\u7EBF\u5730\u6807\u843D\u6210\uFF01",
      short: "\u5929\u9645\u7EBF\u5730\u6807",
      reward: 300,
      color: "#C084FC",
      tip: "\u51EF\u6587\xB7\u6797\u5947\u300A\u57CE\u5E02\u610F\u8C61\u300B\u4E2D\u7684\u5730\u6807\u951A\u70B9\u5DF2\u6811\u7ACB\uFF0C\u57CE\u5E02\u6587\u65C5\u58F0\u671B\u5927\u6DA8\uFF01"
    },
    {
      id: "disc_expansion",
      title: "\u57CE\u89C4\u6218\u7565\uFF1A\u591A\u4E2D\u5FC3\u7EC4\u56E2\u62D3\u57CE\uFF01",
      short: "\u7EC4\u56E2\u9886\u571F\u6269\u5EFA",
      reward: 250,
      color: "#38BDF8",
      tip: "\u6709\u5E8F\u5411\u5916\u62D3\u5C55 8\xD78 \u884C\u653F\u65B0\u533A\uFF0C\u80FD\u907F\u514D\u5E02\u4E2D\u5FC3\u8FC7\u5EA6\u62E5\u5835\u5E76\u6784\u7B51 48\xD748 \u591A\u4E2D\u5FC3\u5927\u90FD\u4F1A\uFF01"
    },
    {
      id: "disc_rail_transit",
      title: "\u7ACB\u4F53\u90FD\u5E02\uFF1A\u8DE8\u6CB3\u94C1\u8DEF\u4E0E\u9AD8\u67B6\u8F68\u4EA4\uFF01",
      short: "\u8F68\u4EA4\u7ACB\u4F53\u90FD\u5E02",
      reward: 320,
      color: "#0EA5E9",
      tip: "\u4EE5\u5E02\u4E2D\u5FC3\u706B\u8F66\u7AD9\u4E0E\u9AD8\u67B6\u8F7B\u8F68\u4E32\u8054\u5404\u884C\u653F\u533A\uFF0C\u5B9E\u73B0\u4F4E\u78B3\u9AD8\u6548\u7684\u8D85\u5927\u90FD\u5E02\u5708\u7ACB\u4F53\u901A\u52E4\uFF01"
    }
  ];
  var KNOWLEDGE_QUIZZES = [
    {
      id: "q_15min",
      q: "\u5DF4\u9ECE\u63A8\u884C\u8457\u540D\u7684\u300C15\u5206\u949F\u751F\u6D3B\u5708\u300D\u57CE\u5E02\u7406\u5FF5\uFF0C\u5176\u6838\u5FC3\u76EE\u6807\u662F\uFF1F",
      options: ["\u5F00\u8F6615\u5206\u949F\u7ED5\u57CE\u4E00\u5708", "\u6B65\u884C/\u9A91\u884C15\u5206\u949F\u6EE1\u8DB3\u5C45\u4F4F\u5DE5\u4F5C\u4F11\u95F2\u9700\u6C42", "\u6BCF15\u5206\u949F\u53D1\u4E00\u73ED\u5730\u94C1"],
      answer: 1,
      explain: "15\u5206\u949F\u751F\u6D3B\u5708\u5F3A\u8C03\u6B65\u884C\u53EF\u8FBE\u7684\u6DF7\u5408\u529F\u80FD\u793E\u533A\uFF0C\u80FD\u51CF\u5C11\u901A\u52E4\u62E5\u5835\u4E0E\u78B3\u6392\u5E76\u663E\u8457\u63D0\u5347\u5E78\u798F\u611F\u3002"
    },
    {
      id: "q_tod",
      q: "\u57CE\u5E02\u89C4\u5212\u672F\u8BED\u300CTOD\uFF08Transit-Oriented Development\uFF09\u300D\u6307\u7684\u662F\uFF1F",
      options: ["\u4EE5\u9AD8\u901F\u516C\u8DEF\u6536\u8D39\u7AD9\u4E3A\u6838\u5FC3\u5F00\u53D1", "\u4EE5\u516C\u5171\u4EA4\u901A\u67A2\u7EBD\u4E3A\u6838\u5FC3\u9AD8\u5BC6\u5EA6\u590D\u5408\u5F00\u53D1", "\u628A\u5546\u4E1A\u5168\u90E8\u642C\u5230\u8FDC\u90CA"],
      answer: 1,
      explain: "\u4E1C\u4EAC\u4E0E\u5E93\u91CC\u8482\u5DF4\u90FD\u662F TOD \u5178\u8303\uFF1A\u7AD9\u70B9\u5468\u8FB9\u5E03\u5C40\u9AD8\u5BC6\u5546\u5708\u4E0E\u4F4F\u5B85\uFF0C\u65E2\u805A\u5BA2\u6D41\u53C8\u6CBB\u5835\u3002"
    },
    {
      id: "q_uhi",
      q: "\u54EA\u79CD\u5E03\u5C40\u6700\u80FD\u6709\u6548\u7F13\u89E3\u300C\u57CE\u5E02\u70ED\u5C9B\u6548\u5E94\u300D\u5E76\u964D\u4F4E\u590F\u5B63\u8857\u9053\u6E29\u5EA6\uFF1F",
      options: ["\u94FA\u6EE1\u6DF1\u8272\u5927\u9762\u79EF\u6CA5\u9752\u505C\u8F66\u573A", "\u8FDE\u7EED\u6797\u836B\u5927\u9053\u3001\u8857\u5FC3\u516C\u56ED\u4E0E\u4EB2\u6C34\u7EFF\u5ECA", "\u5C06\u6240\u6709\u5EFA\u7B51\u5237\u6210\u7EAF\u9ED1\u8272"],
      answer: 1,
      explain: "\u6811\u6728\u906E\u836B\u4E0E\u84B8\u817E\u6548\u5E94\u914D\u5408\u6C34\u4F53\u98CE\u5ECA\uFF0C\u53EF\u4EE4\u5C40\u5730\u6C14\u6E29\u964D\u4F4E 3\u20136\xB0C\u3002"
    },
    {
      id: "q_water_tower",
      q: "\u7EBD\u7EA6\u7B49\u5927\u90FD\u5E02\u5E7F\u6CDB\u91C7\u7528\u9AD8\u67B6\u6C34\u5854\uFF0C\u5B83\u6700\u6838\u5FC3\u7684\u7269\u7406\u539F\u7406\u662F\uFF1F",
      options: ["\u5229\u7528\u9AD8\u5EA6\u91CD\u529B\u52BF\u80FD\u7A33\u5B9A\u7BA1\u7F51\u6C34\u538B", "\u9760\u98CE\u529B\u76F4\u63A5\u5439\u52A8\u6C34\u6D41", "\u53EA\u7528\u6765\u6536\u96C6\u96E8\u6C34\u6D47\u82B1"],
      answer: 0,
      explain: "\u9AD8\u67B6\u6C34\u5854\u5229\u7528\u9759\u6C34\u538B\u529B\u5728\u7528\u6C34\u9AD8\u5CF0\u8865\u538B\uFF0C\u5373\u4F7F\u77ED\u6682\u65AD\u7535\u4ECD\u53EF\u4FDD\u6301\u6C34\u538B\u548C\u6D88\u9632\u4F9B\u6C34\u3002"
    },
    {
      id: "q_eyes",
      q: "\u8457\u540D\u57CE\u5E02\u5B66\u8005\u7B80\xB7\u96C5\u5404\u5E03\u65AF\u63D0\u51FA\u7684\u300C\u8857\u9053\u773C\uFF08Eyes on the Street\uFF09\u300D\u5F3A\u8C03\uFF1F",
      options: ["\u5904\u5904\u88C5\u6EE1\u56F4\u5899\u5C06\u5C0F\u533A\u5B8C\u5168\u5C01\u95ED", "\u6D3B\u8DC3\u6CBF\u8857\u5546\u94FA\u4E0E\u6B65\u884C\u4EBA\u6D41\u5E26\u6765\u7684\u5929\u7136\u793E\u533A\u5B89\u5168\u611F", "\u53EA\u5728\u5929\u7A7A\u5B89\u88C5\u65E0\u4EBA\u673A"],
      answer: 1,
      explain: "\u6709\u6E29\u5EA6\u7684\u6CBF\u8857\u5546\u4E1A\u548C\u6D3B\u8DC3\u6B65\u884C\u7A7A\u95F4\u6BD4\u51B7\u51B0\u51B0\u7684\u5C01\u95ED\u56F4\u5899\u66F4\u80FD\u63D0\u5347\u793E\u533A\u6CBB\u5B89\u4E0E\u5F52\u5C5E\u611F\u3002"
    },
    {
      id: "q_nimby",
      q: "\u5C45\u6C11\u53CD\u5BF9\u628A\u9AD8\u6C61\u67D3\u7535\u5382\u6216\u5DE5\u5382\u5EFA\u5728\u81EA\u5BB6\u9694\u58C1\uFF0C\u8FD9\u5728\u57CE\u89C4\u4E2D\u79F0\u4E3A\uFF1F",
      options: ["\u9A6C\u592A\u6548\u5E94", "\u90BB\u907F\u6548\u5E94\uFF08NIMBY\uFF09", "\u8774\u8776\u6548\u5E94"],
      answer: 1,
      explain: "NIMBY\uFF08Not In My Back Yard\uFF09\u63D0\u9192\u89C4\u5212\u5E08\u8981\u505A\u597D\u98CE\u5411\u9009\u5740\u3001\u7EFF\u5316\u9694\u79BB\u5E26\u4E0E\u6E05\u6D01\u6280\u672F\u5347\u7EA7\u3002"
    },
    {
      id: "q_sponge",
      q: "\u4E2D\u56FD\u6DF1\u5733\u3001\u6B66\u6C49\u5927\u529B\u5EFA\u8BBE\u7684\u300C\u6D77\u7EF5\u57CE\u5E02\u300D\uFF0C\u4E3B\u8981\u89E3\u51B3\u4EC0\u4E48\u57CE\u5E02\u96BE\u9898\uFF1F",
      options: ["\u8BA9\u57CE\u5E02\u50CF\u6D77\u7EF5\u4E00\u6837\u5438\u6C34\u84C4\u6C34\uFF0C\u7F13\u89E3\u5185\u6D9D\u5E76\u5FAA\u73AF\u5229\u7528\u96E8\u6C34", "\u628A\u6240\u6709\u9053\u8DEF\u90FD\u94FA\u6210\u8F6F\u6D77\u7EF5", "\u9650\u5236\u57CE\u5E02\u5EFA\u8BBE\u9AD8\u5C42\u5EFA\u7B51"],
      answer: 0,
      explain: "\u900F\u6C34\u94FA\u88C5\u3001\u751F\u6001\u6E7F\u5730\u516C\u56ED\u4E0E\u4E0B\u51F9\u7EFF\u5730\u5171\u540C\u6784\u6210\u6D77\u7EF5\u57CE\u5E02\uFF0C\u4E0B\u96E8\u5438\u6C34\u3001\u5E72\u65F1\u91CA\u6C34\u3002"
    },
    {
      id: "q_fire",
      q: "\u73B0\u4EE3\u57CE\u5E02\u6D88\u9632\u7AD9\u6309\u7F51\u683C\u5747\u5E03\u7684\u300C\u9EC4\u91D1 5 \u5206\u949F\u300D\u539F\u5219\u57FA\u4E8E\uFF1F",
      options: ["\u6D88\u9632\u8F665\u5206\u949F\u5C31\u4F1A\u6CA1\u6CB9", "\u8D77\u706B\u540E5\u5206\u949F\u5185\u662F\u63A7\u5236\u706B\u52BF\u8513\u5EF6\u7684\u9EC4\u91D1\u6251\u6551\u7A97", "\u6D88\u9632\u5458\u6BCF5\u5206\u949F\u6362\u73ED"],
      answer: 1,
      explain: "\u6D88\u9632\u7B49\u65F6\u5708\u9009\u5740\u76F4\u63A5\u51B3\u5B9A\u4E86\u4F4F\u5B85\u4E0E\u5DE5\u5382\u7684\u751F\u547D\u8D22\u4EA7\u5B89\u5168\u5E95\u7EBF\u3002"
    },
    {
      id: "q_induced",
      q: "\u4EA4\u901A\u5B66\u4E2D\u7684\u300C\u8BF1\u53D1\u9700\u6C42\uFF08Induced Demand\uFF09\u300D\u63ED\u793A\u4E86\u4EC0\u4E48\u53CD\u76F4\u89C9\u73B0\u8C61\uFF1F",
      options: ["\u5355\u7EAF\u62D3\u5BBD\u516C\u8DEF\u5F80\u5F80\u5438\u5F15\u66F4\u591A\u79C1\u5BB6\u8F66\uFF0C\u4E0D\u4E45\u540E\u4F9D\u7136\u62E5\u5835", "\u4FEE\u8DEF\u8D8A\u5BBD\u6C7D\u6CB9\u8D8A\u4FBF\u5B9C", "\u516C\u4EA4\u7AD9\u8D8A\u591A\u8D8A\u5BB9\u6613\u5835\u8F66"],
      answer: 0,
      explain: "\u6CBB\u5835\u6839\u672C\u5728\u4E8E\u53D1\u5C55\u516C\u4EA4\u67A2\u7EBD\uFF08TOD\uFF09\u3001\u6B65\u884C\u8857\u533A\u4E0E\u804C\u4F4F\u5E73\u8861\uFF0C\u800C\u4E0D\u662F\u65E0\u9650\u62D3\u5BBD\u8F66\u9053\u3002"
    },
    {
      id: "q_lynch",
      q: "\u51EF\u6587\xB7\u6797\u5947\u5728\u300A\u57CE\u5E02\u610F\u8C61\u300B\u4E2D\u603B\u7ED3\u7684\u57CE\u5E02\u8BA4\u77E5\u4E94\u8981\u7D20\u4E0D\u5305\u62EC\u54EA\u4E00\u9879\uFF1F",
      options: ["\u9053\u8DEF\u3001\u8FB9\u754C\u3001\u533A\u57DF", "\u8282\u70B9\u3001\u5730\u6807", "\u80A1\u7968\u4EA4\u6613\u5927\u5385"],
      answer: 2,
      explain: "\u6797\u5947\u4E94\u8981\u7D20\uFF08\u9053\u8DEF/\u8FB9\u754C/\u533A\u57DF/\u8282\u70B9/\u5730\u6807\uFF09\u81F3\u4ECA\u662F\u5168\u7403\u57CE\u5E02\u8BBE\u8BA1\u4E0E\u5929\u9645\u7EBF\u89C4\u5212\u7684\u7ECF\u5178\u6559\u6750\u3002"
    }
  ];
  var MAYOR_RULEBOOK_TABS = [
    {
      id: "core",
      short: "\u603B\u5219",
      title: "\u6838\u5FC3\u5FAA\u73AF\u4E0E\u80DC\u8D1F\u664B\u5347\u6CD5\u5219",
      sections: [
        {
          head: "\u{1F3C6} \u5EFA\u57CE\u76EE\u6807\u4E0E\u4E94\u7EA7\u664B\u5347",
          body: "\u4ECE Lv.1 \u521D\u521B\u5C0F\u9547\u8D77\u6B65\uFF0C\u7ECF\u6D3B\u529B\u9547\u533A\u3001\u7E41\u534E\u90FD\u5E02\u3001\u73B0\u4EE3\u90FD\u4F1A\uFF0C\u6700\u7EC8\u664B\u5347 Lv.5\u300C\u56FD\u9645\u540D\u57CE\u300D\u3002\u8FBE\u6210\u4EBA\u53E3\u3001\u5E78\u798F\u5EA6\u4E0E\u6838\u5FC3\u5E02\u653F\u8BBE\u65BD\u6761\u4EF6\u5373\u81EA\u52A8\u664B\u5347\u5E76\u83B7\u5DE8\u989D\u62E8\u6B3E\uFF01"
        },
        {
          head: "\u{1F3C5} \u4E94\u7EF4\u57CE\u5E02\u8BC4\u7EA7\uFF08S / A / B / C\uFF09",
          body: "\u7EFC\u5408\u300C\u5B9C\u5C45 \xB7 \u7ECF\u6D4E \xB7 \u751F\u6001 \xB7 \u4EA4\u901A \xB7 \u79D1\u6559\u300D\u4E94\u9879 0~100 \u6307\u6807\u8BC4\u5B9A\u57CE\u5E02\u661F\u7EA7\u3002Lv.5 \u4E14\u7EFC\u5408\u8BC4\u7EA7\u8FBE A/S \u7EA7\u5373\u8363\u81BA\u4F20\u5947\u7406\u60F3\u4E4B\u57CE\uFF01"
        },
        {
          head: "\u26A0 \u8D22\u653F\u8D64\u5B57\u4E0E\u5E02\u8BAE\u4F1A\u7EBE\u56F0\u6CD5\u5219",
          body: "\u82E5\u73B0\u91D1\u8DCC\u7834 $0 \u8FDB\u5165\u8D64\u5B57\u9884\u8B66\uFF0C\u53EF\u964D\u7EF4\u8282\u6D41\u3001\u8C03\u7A0E\u6216\u53D1\u503A\uFF1B\u82E5\u8DCC\u81F3 -$300 \u89E6\u53D1\u300C\u5E02\u8BAE\u4F1A\u7D27\u6025\u7EBE\u56F0\u300D\u53EF\u4E00\u952E\u91CD\u7EC4\u83B7 $1,200 \u6551\u5E02\u91D1\uFF0C\u7EDD\u4E0D\u6B7B\u6863\u3002"
        },
        {
          head: "\u{1F5FA} \u5B8F\u5927\u9886\u571F\u6269\u5EFA\uFF0816\xD716 \u2192 48\xD748 \xB7 36 \u884C\u653F\u533A\uFF09",
          body: "\u5F00\u5C40\u62E5\u6709\u4E2D\u5FC3 16\xD716\uFF084 \u533A 256 \u683C\uFF09\u4E3B\u57CE\u533A\uFF1B\u53EF\u5411\u4E1C\u5357\u897F\u5317\u56DB\u9762\u516B\u65B9\u9010\u5757\u89E3\u9501 32 \u5757 8\xD78 \u884C\u653F\u65B0\u533A\uFF0C\u6700\u7EC8\u5750\u62E5 2,304 \u683C\u8D85\u5927\u7248\u56FE\uFF0C\u5E76\u914D\u6709\u53F3\u4E0A\u89D2\u53EF\u70B9\u51FB\u6218\u672F\u5C0F\u5730\u56FE\uFF01"
        }
      ]
    },
    {
      id: "rci",
      short: "\u5206\u533A",
      title: "RCI \u9700\u6C42\u4E0E\u5206\u533A\u8FDB\u5316\u89C4\u5219",
      sections: [
        {
          head: "\u{1F4CA} \u9876\u90E8 R / C / I \u9700\u6C42\u6674\u96E8\u8868",
          body: "\u7EFF\u6761(\u4F4F R)\u4EE3\u8868\u4F4F\u623F\u9700\u6C42\u3001\u84DD\u6761(\u5546 C)\u4EE3\u8868\u5546\u5708\u9700\u6C42\u3001\u6A59\u6761(\u4EA7 I)\u4EE3\u8868\u5C31\u4E1A\u4EA7\u503C\u9700\u6C42\u3002\u8DDF\u7740\u9AD8\u9700\u6C42\u6761\u5EFA\u8BBE\uFF0C\u7A0E\u6536\u4E0E\u4EBA\u53E3\u589E\u901F\u6700\u5FEB\uFF01"
        },
        {
          head: "\u{1F3E2} \u81EA\u52A8\u8FDB\u5316\uFF08Lv.1 \u2192 Lv.2 \u2192 Lv.3\uFF09",
          body: "\u4F4F\u5B85/\u5546\u4E1A/\u4EA7\u4E1A\u63A5\u901A\u9053\u8DEF\u3001\u7535\u529B\u4E0E\u4F9B\u6C34\u540E\u81EA\u52A8\u751F\u957F\uFF1A\u5E78\u798F \u226558% \u5347 Lv.2\uFF1B\u5E78\u798F \u226574% \u4E14\u8986\u76D6 \u22652 \u9879\u670D\u52A1\u6216\u5730\u4EF7 \u226568 \u81EA\u52A8\u8DC3\u5347 Lv.3 \u6469\u5929\u5F62\u6001\uFF01"
        },
        {
          head: "\u{1F3ED} \u5EFA\u7B51\u4E13\u5C5E\u5347\u7EA7\u4E0E\u7279\u8272\u4EA4\u4E92",
          body: "\u4EA7\u4E1A\u56ED\u70B9\u51FB\u53EF\u88C5\u300C\u73AF\u4FDD\u6EE4\u7F51\u300D\u6C38\u4E45\u51CF\u6C61 40%\uFF1B\u4F53\u80B2\u9986/\u5E7F\u573A\u53EF\u4E3E\u529E\u300C\u5E02\u6C11\u76DB\u4F1A\u300D\u5F15\u7206\u6587\u65C5\uFF1B\u67CF\u6CB9\u8DEF\u652F\u6301\u70B9\u51FB\u4E00\u952E\u5347\u7EA7\u6797\u836B\u5927\u9053\uFF01"
        }
      ]
    },
    {
      id: "synergy",
      short: "\u534F\u540C",
      title: "\u516D\u5927\u7A7A\u95F4\u534F\u540C\u52A0\u6210\u6CD5\u5219",
      sections: [
        {
          head: "\u2728 15\u5206\u949F\u751F\u6D3B\u5708 & TOD \u516C\u4EA4\u5BFC\u5411",
          body: "\u4F4F\u5B85\u5468\u8FB9\u8986\u76D6 \u22653 \u9879\u516C\u5171\u8BBE\u65BD\uFF08\u516C\u56ED/\u5B66\u6821/\u533B\u7597/\u6D88\u9632/\u6CBB\u5B89/\u516C\u4EA4\uFF09\u2192 \u5730\u4EF7 +15%\u3001\u5E78\u798F +10\u3001\u5347\u7EA7 +40%\uFF1B\u516C\u4EA4\u67A2\u7EBD 3.6 \u683C\u5185\u5546\u4E1A\u4EA7\u7A0E\u6700\u9AD8 +22%\uFF01"
        },
        {
          head: "\u{1F333} \u7EFF\u80BA\u9694\u79BB\u5E26 & \u6EE8\u6C34\u666F\u89C2\u6EA2\u4EF7",
          body: "\u516C\u56ED\u3001\u6797\u836B\u9053\u4E0E\u690D\u7269\u56ED\u5F3A\u529B\u5438\u9644\u5DE5\u4E1A\u4E0E\u706B\u7535\u70DF\u5C18\uFF1B\u4E34\u6C34\u4F4F\u5B85/\u516C\u56ED/\u5E7F\u573A\u4EAB\u6C34\u5CB8\u6EA2\u4EF7\uFF0C\u6EE8\u6C34\u6CF5\u7AD9\u4E34\u6C34\u989D\u5916\u589E\u4EA7 +45 kL\uFF01"
        },
        {
          head: "\u{1F52C} \u4EA7\u5B66\u7814\u79D1\u521B & \u78B3\u4E2D\u548C\u6E05\u6D01\u7535\u7F51",
          body: "\u7406\u5DE5\u5B66\u9662\u8BA9\u4EA7\u4E1A\u56ED\u8715\u53D8\u4E3A\u7EFF\u8272\u79D1\u521B\u8C37\uFF08\u6C61\u67D3 -72%\u3001\u7A0E\u6536 +28%\uFF09\uFF1B\u98CE\u7535+\u5149\u4F0F\u4F9B\u7535\u5360\u6BD4 \u226560% \u6FC0\u6D3B\u300C\u78B3\u4E2D\u548C\u793A\u8303\u57CE\u300D\u5168\u57CE\u751F\u6001\u52A0\u6210\uFF01"
        }
      ]
    },
    {
      id: "infra",
      short: "\u57FA\u5EFA",
      title: "\u6C34\u7535\u3001\u4EA4\u901A\u4E0E 7 \u5927\u6570\u636E\u89C6\u56FE",
      sections: [
        {
          head: "\u26A1\u{1F4A7} \u4F18\u5148\u5206\u914D\u4E0E\u5B9E\u65F6\u7BA1\u7F51",
          body: "\u6C34\u7535\u7531\u5E02\u653F\u5385\u5411\u5916\u4F18\u5148\u4F9B\u7ED9\uFF1B\u4E00\u65E6\u7F3A\u7535\u6216\u7F3A\u6C34\uFF0C\u53D7\u635F\u5EFA\u7B51\u5E78\u798F -22 \u4E14\u505C\u6B62\u751F\u957F\u3002\u70B9\u51FB\u7535\u5382/\u6C34\u5854\u81EA\u52A8\u70B9\u4EAE\u5168\u57CE\u6D41\u52A8\u7BA1\u7F51\uFF01"
        },
        {
          head: "\u{1F686} \u7ACB\u4F53\u8F68\u4EA4\u3001\u8DE8\u6CB3\u5927\u6865\u4E0E\u76F4\u7EBF/\u66F2\u7EBF\u5DE5\u5177",
          body: "\u9053\u8DEF\u3001\u57CE\u5E02\u9AD8\u901F\u3001\u9AD8\u67B6\u8F7B\u8F68\u4E0E\u53CC\u5411\u94C1\u8DEF\u5747\u652F\u6301\u76F4\u7EBF/\u66F2\u7EBF\u62C9\u7EBF\u4E0E\u8DE8\u6CB3\u67B6\u6865\uFF1B\u8F68\u4EA4\u66F4\u53EF\u5207\u6362 +10m \u9AD8\u67B6\u8DE8\u8D8A\u9053\u8DEF\u6216 -10m \u4E0B\u7A7F\u96A7\u9053\uFF0C\u8054\u52A8\u4E2D\u5FC3\u8F66\u7AD9\u5927\u5E45\u62C9\u52A8\u5BA2\u6D41\uFF01"
        },
        {
          head: "\u{1F5FA} 8 \u5927\u4E13\u4E1A\u89C4\u5212\u6570\u636E\u89C6\u56FE",
          body: "\u968F\u65F6\u5207\u6362\u300C\u5B9E\u666F / \u4EA4\u901A\u8F68\u4EA4 / \u7535\u7F51 / \u6C34\u7F51 / \u670D\u52A1 / \u5730\u4EF7 / \u751F\u6001 / \u5E78\u798F\u300D8 \u79CD\u89C6\u56FE\uFF0C\u50CF\u5929\u9645\u7EBF\u603B\u89C4\u5212\u5E08\u4E00\u6837\u7CBE\u51C6\u8BCA\u65AD\u5168\u57CE 2,304 \u683C\u3002"
        }
      ]
    },
    {
      id: "finance",
      short: "\u8D22\u653F",
      title: "\u7A0E\u6536\u3001\u6CD5\u4EE4\u3001\u8BF7\u613F\u4E0E\u57CE\u5E02\u767E\u79D1",
      sections: [
        {
          head: "\u{1F3DB} \u7A0E\u7387\u4E0E\u5E02\u653F\u6CD5\u4EE4\u6760\u6746",
          body: "5% \u4F4E\u7A0E\u51B2\u4EBA\u53E3\u30018% \u7A33\u5065\u5747\u8861\u300112% \u5E94\u6025\u7B79\u8D44\uFF1B5 \u9879\u5E02\u653F\u6CD5\u4EE4\u53EF\u6309\u9700\u5B9E\u65F6\u5F00\u5173\uFF0C\u642D\u914D\u6700\u591A 2 \u7B14\u5E02\u653F\u5EFA\u8BBE\u503A\u64AC\u52A8\u65E9\u671F\u817E\u98DE\u3002"
        },
        {
          head: "\u{1F514} \u5E02\u6C11\u8BF7\u613F\u4E0E\u89C4\u5212\u542C\u8BC1\u4F1A",
          body: "\u57CE\u5E02\u53D1\u5C55\u4E2D\u5C06\u89E6\u53D1\u968F\u673A\u5E02\u6C11\u8BF7\u613F\u4E0E\u57CE\u89C4\u542C\u8BC1\u4F1A\uFF0C\u5B8C\u5584\u7684\u6D88\u9632\u4E0E\u533B\u7597\u8986\u76D6\u53EF\u628A\u707E\u5BB3\u5371\u673A\u5316\u4E3A\u4E30\u539A\u8D22\u653F\u5609\u5956\uFF01"
        },
        {
          head: "\u{1F393} \u8FB9\u73A9\u8FB9\u5B66\u771F\u5B9E\u57CE\u5E02\u77E5\u8BC6",
          body: "\u5EFA\u9020 35 \u79CD\u5E02\u653F\u4E0E\u8F68\u4EA4\u8BBE\u65BD\u89E3\u9501\u5BF9\u5E94\u771F\u5B9E\u57CE\u89C4\u77E5\u8BC6\u5361\uFF0C\u89E6\u53D1 10 \u5927\u57CE\u5E02\u73B0\u8C61\u83B7\u89C4\u5212\u5956\u91D1\uFF0C\u8FD8\u53EF\u5728\u300A\u57CE\u5E02\u767E\u79D1\u300B\u7B54\u9898\u51B2\u51FB\u300C\u8054\u5408\u56FD\u4EBA\u5C45\u5BFC\u5E08\u300D\uFF01"
        }
      ]
    }
  ];

  // src/engine.js
  var DIRS = [
    [0, -1, 1],
    // N
    [1, 0, 2],
    // E
    [0, 1, 4],
    // S
    [-1, 0, 8]
    // W
  ];
  var CAR_COLORS = ["#DC2626", "#2563EB", "#F8FAFC", "#10B981", "#F97316", "#0284C7", "#64748B", "#8B5CF6"];
  var SUV_COLORS = ["#1E3A8A", "#0F766E", "#B91C1C", "#334155", "#E2E8F0", "#D97706"];
  var TRUCK_CARGO_COLORS = ["#F8FAFC", "#FEF3C7", "#DBEAFE", "#DCFCE7", "#FFE4E6"];
  var BUS_LIVERIES = [
    { body: "#0284C7", stripe: "#F8FAFC", roof: "#E0F2FE" },
    { body: "#059669", stripe: "#ECFDF5", roof: "#D1FAE5" },
    { body: "#2563EB", stripe: "#DBEAFE", roof: "#F8FAFC" }
  ];
  var WALKER_SHIRTS = ["#EF4444", "#3B82F6", "#F59E0B", "#10B981", "#8B5CF6", "#EC4899", "#F97316", "#06B6D4", "#F8FAFC"];
  var WALKER_PANTS = ["#1E293B", "#334155", "#1D4ED8", "#78350F", "#475569"];
  var WALKER_SKINS = ["#FDE68A", "#FDBA74", "#E5B89B", "#C68642", "#F5D0B5"];
  var WALKER_HAIRS = ["#0F172A", "#3B2314", "#78350F", "#92400E", "#1E293B"];
  function createDefaultSave() {
    return {
      version: 1,
      soundOn: true,
      selectedMap: "sunny_bay",
      tutorialDone: false,
      bestPop: 0,
      bestTier: 1,
      bestCash: 0,
      totalBuilt: 0,
      activeCity: null
    };
  }
  function normalizeSave(raw) {
    const base = createDefaultSave();
    if (!raw || typeof raw !== "object") return base;
    return {
      version: 1,
      soundOn: typeof raw.soundOn === "boolean" ? raw.soundOn : true,
      selectedMap: MAP_BY_ID[raw.selectedMap] ? raw.selectedMap : "sunny_bay",
      tutorialDone: typeof raw.tutorialDone === "boolean" ? raw.tutorialDone : false,
      bestPop: Number.isFinite(raw.bestPop) ? Math.max(0, Math.floor(raw.bestPop)) : 0,
      bestTier: Number.isFinite(raw.bestTier) ? Math.max(1, Math.min(5, Math.floor(raw.bestTier))) : 1,
      bestCash: Number.isFinite(raw.bestCash) ? Math.max(0, Math.floor(raw.bestCash)) : 0,
      totalBuilt: Number.isFinite(raw.totalBuilt) ? Math.max(0, Math.floor(raw.totalBuilt)) : 0,
      activeCity: raw.activeCity && typeof raw.activeCity === "object" ? raw.activeCity : null
    };
  }
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }
  var CityEngine = class {
    constructor(opts = {}) {
      this.rng = typeof opts.rng === "function" ? opts.rng : Math.random;
      this.mapDef = MAP_BY_ID[opts.mapId] || MAPS[0];
      this.mapId = this.mapDef.id;
      this.cityName = opts.cityName || this.mapDef.name;
      this.day = 1;
      this.dayProgress = 0;
      this.timeOfDay = 0.28;
      this.lightingMode = "day";
      this.speed = 1;
      this.cash = this.mapDef.startCash;
      this.cityBills = 50;
      this.cityGems = 100;
      this.mayorTier = 1;
      this.taxRate = 8;
      this.policies = {};
      this.bonds = [];
      this.activeBuffs = [];
      this.claimedQuests = [];
      this.pendingEvent = null;
      this.eventCooldown = 8;
      this.totalBuilt = 0;
      this.totalEarned = 0;
      this.tutorialDone = false;
      this.unlockedKnowledge = ["city_hall", "road"];
      this.discoveries = [];
      this.solvedQuizzes = [];
      this.festivalCooldown = 0;
      this.deficitDays = 0;
      this.bailoutCount = 0;
      this._suppressDiscoveries = !!opts.suppressDiscoveries;
      this.gridSize = MAX_GRID_SIZE;
      this.baseGridSize = BASE_GRID_SIZE;
      this.unlockedSectors = new Set(CORE_SECTOR_IDS);
      this.grid = [];
      this.fields = this._createEmptyFields();
      this.events = [];
      this.cars = [];
      this.highwayCars = [];
      this.trains = [];
      this.metros = [];
      this.walkers = [];
      this._roadIndices = [];
      this._walkableRoadIndices = [];
      this._railIndices = [];
      this._metroIndices = [];
      this._parkIndices = [];
      this.stats = {
        population: 0,
        jobs: 0,
        happiness: 75,
        powerSupply: 0,
        powerDemand: 0,
        waterSupply: 0,
        waterDemand: 0,
        revenue: 0,
        upkeep: 0,
        netIncome: 0,
        revenueBreakdown: { res: 0, com: 0, ind: 0, tourism: 0, grant: 0 },
        upkeepBreakdown: { facilities: 0, policies: 0, bonds: 0 },
        demand: { R: 70, C: 45, I: 55 },
        counts: {},
        roadCount: 0,
        highwayTiles: 0,
        railTiles: 0,
        metroTiles: 0,
        bridgeTiles: 0,
        transitRidership: 0,
        powerFacilities: 0,
        waterFacilities: 0,
        lv2PlusZones: 0,
        cityHallPos: [...this.mapDef.cityHallPos],
        unpoweredCount: 0,
        unwateredCount: 0,
        noRoadCount: 0,
        buildingScore: 0,
        trafficScore: 88,
        cleanEnergyRatio: 1,
        cleanGridActive: false,
        ecoScore: 80,
        avgPollution: 0,
        serviceCoveragePct: 0,
        eduCoveragePct: 0,
        cityDimensions: { livability: 72, economy: 58, ecology: 80, traffic: 88, innovation: 36 },
        cityScoreAvg: 67,
        cityGrade: "B",
        cityGradeTitle: "\u7A33\u5065\u6210\u957F\u65B0\u57CE",
        cityGradeColor: "#38BDF8",
        synergyCounts: { min15: 0, tod: 0, greenbelt: 0, waterfront: 0, innovation: 0 },
        deficitWarning: false,
        bailoutNeeded: false,
        unlockedSectors: CORE_SECTOR_IDS.length,
        expandedSectors: 0,
        totalSectors: SECTORS_PER_SIDE * SECTORS_PER_SIDE,
        unlockedTiles: BASE_GRID_SIZE * BASE_GRID_SIZE,
        buildableTiles: 0,
        usedBuildableTiles: 0,
        minUnlockedX: CORE_OFFSET,
        minUnlockedY: CORE_OFFSET,
        maxUnlockedX: CORE_OFFSET + BASE_GRID_SIZE - 1,
        maxUnlockedY: CORE_OFFSET + BASE_GRID_SIZE - 1
      };
      if (opts.savedCity) {
        this._loadFromSaved(opts.savedCity);
      } else {
        this._initFreshMap();
      }
      this.recompute();
      this._syncAmbientEntities();
    }
    _createEmptyFields() {
      const n = GRID_SIZE * GRID_SIZE;
      return {
        fire: new Float32Array(n),
        police: new Float32Array(n),
        health: new Float32Array(n),
        edu: new Float32Array(n),
        park: new Float32Array(n),
        transit: new Float32Array(n),
        powerBoost: new Float32Array(n),
        pollution: new Float32Array(n),
        rawPollution: new Float32Array(n),
        scrub: new Float32Array(n),
        landValue: new Float32Array(n),
        happiness: new Float32Array(n),
        cleanTech: new Uint8Array(n)
      };
    }
    _initFreshMap() {
      this.unlockedSectors = new Set(CORE_SECTOR_IDS);
      this.grid = [];
      for (let y = 0; y < MAX_GRID_SIZE; y++) {
        for (let x = 0; x < MAX_GRID_SIZE; x++) {
          const idx = y * MAX_GRID_SIZE + x;
          const sectorX = Math.floor(x / SECTOR_SIZE);
          const sectorY = Math.floor(y / SECTOR_SIZE);
          const sectorId = `${sectorX},${sectorY}`;
          const terrain = this.mapDef.terrainAt(x, y);
          this.grid.push({
            x,
            y,
            idx,
            sectorX,
            sectorY,
            sectorId,
            terrain,
            unlocked: this.unlockedSectors.has(sectorId),
            building: null,
            trackOverlay: null
          });
        }
      }
      const [hx, hy] = this.mapDef.cityHallPos;
      this.tileAt(hx, hy).building = this._makeBuilding("city_hall", 1);
      for (const [rx, ry] of this.mapDef.starterRoads) {
        const t = this.tileAt(rx, ry);
        if (t && t.unlocked && t.terrain !== "water" && !t.building) {
          t.building = this._makeBuilding("road", 1);
        }
      }
    }
    _makeBuilding(id, level = 1, elevation = null) {
      const def = FACILITY_MAP[id];
      const elev = elevation !== null && elevation !== void 0 ? elevation : (def == null ? void 0 : def.defaultElevation) || 0;
      return {
        id,
        level,
        pop: 0,
        jobs: 0,
        growth: 0,
        powered: true,
        watered: true,
        hasRoad: true,
        roadConnected: true,
        happiness: 75,
        landValue: 60,
        pollution: 0,
        cleanTech: false,
        ecoFilter: false,
        roadMask: 0,
        trackMask: 0,
        elevation: elev,
        isBridge: false,
        synergies: [],
        coveredBuildings: 0,
        coveredPop: 0
      };
    }
    _loadFromSaved(s) {
      var _a;
      this.mapDef = MAP_BY_ID[s.mapId] || MAPS[0];
      this.mapId = this.mapDef.id;
      this.cityName = s.cityName || this.mapDef.name;
      this.day = Math.max(1, Math.floor(s.day || 1));
      this.dayProgress = clamp(Number(s.dayProgress) || 0, 0, 0.99);
      this.timeOfDay = clamp(Number(s.timeOfDay) || 0.28, 0, 1);
      this.lightingMode = ["day", "dusk", "auto"].includes(s.lightingMode) ? s.lightingMode : "day";
      this.cash = Number.isFinite(s.cash) ? Math.round(s.cash) : this.mapDef.startCash;
      this.cityBills = Number.isFinite(s.cityBills) ? Math.round(s.cityBills) : 50;
      this.cityGems = Number.isFinite(s.cityGems) ? Math.round(s.cityGems) : 100;
      this.mayorTier = clamp(Math.floor(s.mayorTier || 1), 1, 5);
      this.taxRate = TAX_LEVELS.some((t) => t.rate === s.taxRate) ? s.taxRate : 8;
      this.policies = s.policies && typeof s.policies === "object" ? { ...s.policies } : {};
      this.bonds = Array.isArray(s.bonds) ? s.bonds.slice(0, 2).map((b) => ({
        remainingDays: Math.max(1, Math.floor(b.remainingDays || 1)),
        dailyPayment: Math.max(1, Math.floor(b.dailyPayment || 90))
      })) : [];
      this.activeBuffs = Array.isArray(s.activeBuffs) ? s.activeBuffs.map((b) => ({
        daysLeft: Math.max(1, Math.floor(b.daysLeft || 1)),
        incomeMult: Number(b.incomeMult) || 1,
        happyBonus: Number(b.happyBonus) || 0
      })) : [];
      this.claimedQuests = Array.isArray(s.claimedQuests) ? [...s.claimedQuests] : [];
      this.pendingEvent = s.pendingEvent && CITY_EVENTS.some((e) => e.id === s.pendingEvent.id) ? CITY_EVENTS.find((e) => e.id === s.pendingEvent.id) : null;
      this.eventCooldown = Number.isFinite(s.eventCooldown) ? Math.max(1, Math.floor(s.eventCooldown)) : 8;
      this.totalBuilt = Math.max(0, Math.floor(s.totalBuilt || 0));
      this.totalEarned = Math.max(0, Math.floor(s.totalEarned || 0));
      this.tutorialDone = !!s.tutorialDone;
      this.unlockedKnowledge = Array.isArray(s.unlockedKnowledge) ? Array.from(/* @__PURE__ */ new Set(["city_hall", "road", ...s.unlockedKnowledge.filter((k) => !!CITY_KNOWLEDGE[k])])) : ["city_hall", "road"];
      this.discoveries = Array.isArray(s.discoveries) ? Array.from(new Set(s.discoveries.filter((id) => URBAN_DISCOVERIES.some((d) => d.id === id)))) : [];
      this.solvedQuizzes = Array.isArray(s.solvedQuizzes) ? Array.from(new Set(s.solvedQuizzes.filter((id) => KNOWLEDGE_QUIZZES.some((q) => q.id === id)))) : [];
      this.festivalCooldown = Math.max(0, Math.floor(s.festivalCooldown || 0));
      this.deficitDays = Math.max(0, Math.floor(s.deficitDays || 0));
      this.bailoutCount = Math.max(0, Math.floor(s.bailoutCount || 0));
      const isLegacy20 = !s.gridSize || s.gridSize <= 20;
      const shift = isLegacy20 ? CORE_OFFSET : 0;
      this.unlockedSectors = new Set(CORE_SECTOR_IDS);
      if (!isLegacy20 && Array.isArray(s.unlockedSectors)) {
        for (const sid of s.unlockedSectors) {
          if (LAND_SECTOR_BY_ID[sid] || CORE_SECTOR_IDS.includes(sid)) {
            this.unlockedSectors.add(sid);
          }
        }
      } else if (isLegacy20 && Array.isArray(s.unlockedSectors)) {
        for (const sid of s.unlockedSectors) {
          const [osx, osy] = String(sid).split(",").map(Number);
          if (!Number.isFinite(osx) || !Number.isFinite(osy)) continue;
          if (osx >= 3 || osy >= 3) {
            const mx = clamp(osx * 4 + 2 + shift, 0, MAX_GRID_SIZE - 1);
            const my = clamp(osy * 4 + 2 + shift, 0, MAX_GRID_SIZE - 1);
            const nsid = `${Math.floor(mx / SECTOR_SIZE)},${Math.floor(my / SECTOR_SIZE)}`;
            if (LAND_SECTOR_BY_ID[nsid] || CORE_SECTOR_IDS.includes(nsid)) {
              this.unlockedSectors.add(nsid);
            }
          }
        }
      }
      if (isLegacy20 && Array.isArray(s.buildings)) {
        for (const item of s.buildings) {
          if (!item || !FACILITY_MAP[item.id]) continue;
          const nx = Math.floor(item.x) + shift;
          const ny = Math.floor(item.y) + shift;
          if (nx >= 0 && ny >= 0 && nx < MAX_GRID_SIZE && ny < MAX_GRID_SIZE) {
            const nsid = `${Math.floor(nx / SECTOR_SIZE)},${Math.floor(ny / SECTOR_SIZE)}`;
            if (LAND_SECTOR_BY_ID[nsid] || CORE_SECTOR_IDS.includes(nsid)) {
              this.unlockedSectors.add(nsid);
            }
          }
        }
      }
      this.grid = [];
      for (let y = 0; y < MAX_GRID_SIZE; y++) {
        for (let x = 0; x < MAX_GRID_SIZE; x++) {
          const idx = y * MAX_GRID_SIZE + x;
          const sectorX = Math.floor(x / SECTOR_SIZE);
          const sectorY = Math.floor(y / SECTOR_SIZE);
          const sectorId = `${sectorX},${sectorY}`;
          const terrain = this.mapDef.terrainAt(x, y);
          this.grid.push({
            x,
            y,
            idx,
            sectorX,
            sectorY,
            sectorId,
            terrain,
            unlocked: this.unlockedSectors.has(sectorId),
            building: null,
            trackOverlay: null
          });
        }
      }
      let hasHall = false;
      if (Array.isArray(s.buildings)) {
        for (const item of s.buildings) {
          if (!item || !FACILITY_MAP[item.id]) continue;
          const def = FACILITY_MAP[item.id];
          const nx = Math.floor(item.x) + shift;
          const ny = Math.floor(item.y) + shift;
          const t = this.tileAt(nx, ny);
          if (!t || !t.unlocked) continue;
          if (t.terrain === "water" && !def.canBridgeWater) continue;
          const elev = Number.isFinite(item.elevation) ? item.elevation : def.defaultElevation || 0;
          const b = this._makeBuilding(item.id, clamp(Math.floor(item.level || 1), 1, 3), elev);
          b.pop = Math.max(0, Number(item.pop) || 0);
          b.jobs = Math.max(0, Number(item.jobs) || 0);
          b.growth = clamp(Number(item.growth) || 0, 0, 100);
          b.ecoFilter = !!item.ecoFilter;
          b.isBridge = t.terrain === "water" || !!item.isBridge;
          t.building = b;
          if (!this.unlockedKnowledge.includes(item.id) && CITY_KNOWLEDGE[item.id]) {
            this.unlockedKnowledge.push(item.id);
          }
          if (item.id === "city_hall") hasHall = true;
        }
      }
      if (Array.isArray(s.trackOverlays)) {
        for (const ov of s.trackOverlays) {
          if (!ov || !FACILITY_MAP[ov.id]) continue;
          const nx = Math.floor(ov.x) + shift;
          const ny = Math.floor(ov.y) + shift;
          const t = this.tileAt(nx, ny);
          if (!t || !t.unlocked) continue;
          const def = FACILITY_MAP[ov.id];
          const elev = Number.isFinite(ov.elevation) ? ov.elevation : (_a = def.defaultElevation) != null ? _a : 0;
          const tb = this._makeBuilding(ov.id, 1, elev);
          tb.isBridge = t.terrain === "water" || !!ov.isBridge;
          t.trackOverlay = tb;
        }
      }
      if (!hasHall) {
        const [hx, hy] = this.mapDef.cityHallPos;
        this.tileAt(hx, hy).building = this._makeBuilding("city_hall", 1);
      }
    }
    exportState() {
      const buildings = [];
      const trackOverlays = [];
      for (const t of this.grid) {
        if (t.building) {
          buildings.push({
            x: t.x,
            y: t.y,
            id: t.building.id,
            level: t.building.level,
            pop: Math.round(t.building.pop),
            jobs: Math.round(t.building.jobs),
            growth: Math.round(t.building.growth),
            ecoFilter: !!t.building.ecoFilter,
            elevation: t.building.elevation || 0,
            isBridge: !!t.building.isBridge
          });
        }
        if (t.trackOverlay) {
          trackOverlays.push({
            x: t.x,
            y: t.y,
            id: t.trackOverlay.id,
            elevation: Number.isFinite(t.trackOverlay.elevation) ? t.trackOverlay.elevation : 0,
            isBridge: !!t.trackOverlay.isBridge
          });
        }
      }
      return {
        gridSize: MAX_GRID_SIZE,
        mapId: this.mapId,
        cityName: this.cityName,
        day: this.day,
        dayProgress: Number(this.dayProgress.toFixed(3)),
        timeOfDay: Number(this.timeOfDay.toFixed(3)),
        lightingMode: this.lightingMode,
        cash: Math.round(this.cash),
        cityBills: Math.round(this.cityBills || 50),
        cityGems: Math.round(this.cityGems || 100),
        mayorTier: this.mayorTier,
        taxRate: this.taxRate,
        policies: { ...this.policies },
        bonds: this.bonds.map((b) => ({ ...b })),
        activeBuffs: this.activeBuffs.map((b) => ({ ...b })),
        claimedQuests: [...this.claimedQuests],
        pendingEvent: this.pendingEvent ? { id: this.pendingEvent.id } : null,
        eventCooldown: this.eventCooldown,
        totalBuilt: this.totalBuilt,
        totalEarned: Math.round(this.totalEarned),
        tutorialDone: !!this.tutorialDone,
        unlockedKnowledge: [...this.unlockedKnowledge],
        discoveries: [...this.discoveries],
        solvedQuizzes: [...this.solvedQuizzes],
        festivalCooldown: this.festivalCooldown,
        deficitDays: this.deficitDays,
        bailoutCount: this.bailoutCount,
        unlockedSectors: Array.from(this.unlockedSectors).sort(),
        buildings,
        trackOverlays
      };
    }
    // ============ 城市领土扩建系统（12×12 起步 -> 20×20，16 块 4×4 可解锁新区） ============
    getSectorDef(sx, sy) {
      if (sx < 0 || sy < 0 || sx >= SECTORS_PER_SIDE || sy >= SECTORS_PER_SIDE) return null;
      const id = `${sx},${sy}`;
      if (LAND_SECTOR_BY_ID[id]) return LAND_SECTOR_BY_ID[id];
      return {
        id,
        sx,
        sy,
        ring: 0,
        cost: 0,
        reqTier: 1,
        badge: "\u{1F3DB}",
        name: "\u6838\u5FC3\u8001\u57CE\u533A",
        desc: "\u57CE\u5E02\u521D\u59CB\u6838\u5FC3\u89C4\u5212\u533A",
        x0: sx * SECTOR_SIZE,
        y0: sy * SECTOR_SIZE,
        x1: (sx + 1) * SECTOR_SIZE - 1,
        y1: (sy + 1) * SECTOR_SIZE - 1
      };
    }
    isSectorUnlocked(sx, sy) {
      if (sx < 0 || sy < 0 || sx >= SECTORS_PER_SIDE || sy >= SECTORS_PER_SIDE) return false;
      return this.unlockedSectors.has(`${sx},${sy}`);
    }
    isSectorAdjacentToUnlocked(sx, sy) {
      if (sx < 0 || sy < 0 || sx >= SECTORS_PER_SIDE || sy >= SECTORS_PER_SIDE) return false;
      return this.isSectorUnlocked(sx - 1, sy) || this.isSectorUnlocked(sx + 1, sy) || this.isSectorUnlocked(sx, sy - 1) || this.isSectorUnlocked(sx, sy + 1);
    }
    getSectorStats(sx, sy) {
      const def = this.getSectorDef(sx, sy);
      if (!def) return null;
      let grass = 0;
      let sand = 0;
      let hill = 0;
      let water = 0;
      let waterfront = 0;
      for (let y = def.y0; y <= def.y1; y++) {
        for (let x = def.x0; x <= def.x1; x++) {
          const t = this.tileAt(x, y);
          if (!t) continue;
          if (t.terrain === "water") water += 1;
          else {
            if (t.terrain === "sand") sand += 1;
            else if (t.terrain === "hill") hill += 1;
            else grass += 1;
            if (this.isAdjacentToWater(x, y)) waterfront += 1;
          }
        }
      }
      const buildable = grass + sand + hill;
      return { total: SECTOR_SIZE * SECTOR_SIZE, grass, sand, hill, water, buildable, waterfront };
    }
    getDistrictStats(sx, sy) {
      const def = this.getSectorDef(sx, sy);
      if (!def) return null;
      const terrainSummary = this.getSectorStats(sx, sy);
      let population = 0;
      let jobs = 0;
      let buildingCount = 0;
      let roadCount = 0;
      let trackCount = 0;
      let happySum = 0;
      let valSum = 0;
      let polSum = 0;
      let tileCount = 0;
      for (let y = def.y0; y <= def.y1; y++) {
        for (let x = def.x0; x <= def.x1; x++) {
          const t = this.tileAt(x, y);
          if (!t) continue;
          tileCount += 1;
          happySum += this.fields.happiness[t.idx] || 64;
          valSum += this.fields.landValue[t.idx] || 55;
          polSum += this.fields.pollution[t.idx] || 0;
          if (t.building) {
            const d = FACILITY_MAP[t.building.id];
            if (d == null ? void 0 : d.isRoad) roadCount += 1;
            else if (d == null ? void 0 : d.isTrack) trackCount += 1;
            else buildingCount += 1;
            population += Math.round(t.building.pop || 0);
            jobs += Math.round(t.building.jobs || 0);
          }
          if (t.trackOverlay) trackCount += 1;
        }
      }
      return {
        def,
        unlocked: this.isSectorUnlocked(sx, sy),
        adjacent: this.isSectorAdjacentToUnlocked(sx, sy),
        terrainSummary,
        population,
        jobs,
        buildingCount,
        roadCount,
        trackCount,
        avgHappiness: tileCount ? Math.round(happySum / tileCount) : 70,
        avgLandValue: tileCount ? Math.round(valSum / tileCount) : 55,
        avgPollution: tileCount ? Number((polSum / tileCount).toFixed(1)) : 0
      };
    }
    getUnlockedBounds() {
      let minX = MAX_GRID_SIZE - 1;
      let minY = MAX_GRID_SIZE - 1;
      let maxX = 0;
      let maxY = 0;
      for (const sid of this.unlockedSectors) {
        const [sxStr, syStr] = sid.split(",");
        const sx = Number(sxStr);
        const sy = Number(syStr);
        if (Number.isFinite(sx)) {
          minX = Math.min(minX, sx * SECTOR_SIZE);
          maxX = Math.max(maxX, (sx + 1) * SECTOR_SIZE - 1);
        }
        if (Number.isFinite(sy)) {
          minY = Math.min(minY, sy * SECTOR_SIZE);
          maxY = Math.max(maxY, (sy + 1) * SECTOR_SIZE - 1);
        }
      }
      if (minX > maxX || minY > maxY) {
        return {
          minX: CORE_OFFSET,
          minY: CORE_OFFSET,
          maxX: CORE_OFFSET + BASE_GRID_SIZE - 1,
          maxY: CORE_OFFSET + BASE_GRID_SIZE - 1
        };
      }
      return { minX, minY, maxX, maxY };
    }
    canExpandSector(sx, sy) {
      const def = this.getSectorDef(sx, sy);
      if (!def) return { ok: false, reason: "\u65E0\u6548\u9886\u571F\u5730\u5757" };
      const terrainSummary = this.getSectorStats(sx, sy);
      if (this.isSectorUnlocked(sx, sy)) {
        return { ok: false, alreadyUnlocked: true, adjacent: true, cost: 0, reqTier: def.reqTier, def, terrainSummary, reason: "\u8BE5\u9886\u571F\u5DF2\u89E3\u9501" };
      }
      const adjacent = this.isSectorAdjacentToUnlocked(sx, sy);
      if (!adjacent) {
        return { ok: false, alreadyUnlocked: false, adjacent: false, cost: def.cost, reqTier: def.reqTier, def, terrainSummary, reason: "\u9700\u5148\u89E3\u9501\u4E0E\u4E4B\u76F8\u90BB\u7684\u9886\u571F" };
      }
      if (this.mayorTier < def.reqTier) {
        return {
          ok: false,
          alreadyUnlocked: false,
          adjacent: true,
          cost: def.cost,
          reqTier: def.reqTier,
          def,
          terrainSummary,
          reason: `\u9700\u664B\u5347\u81F3 Lv.${def.reqTier} \u5E02\u957F`
        };
      }
      if (this.cash < def.cost) {
        return {
          ok: false,
          alreadyUnlocked: false,
          adjacent: true,
          cost: def.cost,
          reqTier: def.reqTier,
          def,
          terrainSummary,
          reason: `\u8D44\u91D1\u4E0D\u8DB3\uFF08\u9700\u8981 $${def.cost.toLocaleString()}\uFF09`
        };
      }
      return { ok: true, alreadyUnlocked: false, adjacent: true, cost: def.cost, reqTier: def.reqTier, def, terrainSummary, reason: "" };
    }
    expandSector(sx, sy) {
      const check = this.canExpandSector(sx, sy);
      if (!check.ok) return { ok: false, reason: check.reason };
      const def = check.def;
      this.cash -= def.cost;
      this.unlockedSectors.add(def.id);
      const tiles = [];
      for (let y = def.y0; y <= def.y1; y++) {
        for (let x = def.x0; x <= def.x1; x++) {
          const t = this.tileAt(x, y);
          if (t) {
            t.unlocked = true;
            tiles.push({ x, y });
          }
        }
      }
      this.recompute();
      this._syncAmbientEntities();
      this.events.push({
        type: "expandLand",
        sx,
        sy,
        sectorId: def.id,
        name: def.name,
        cost: def.cost,
        centerX: def.x0 + (SECTOR_SIZE - 1) * 0.5,
        centerY: def.y0 + (SECTOR_SIZE - 1) * 0.5,
        tiles,
        unlockedSectors: this.unlockedSectors.size,
        totalSectors: SECTORS_PER_SIDE * SECTORS_PER_SIDE
      });
      this._checkUrbanDiscoveries();
      this._checkTierUps();
      return {
        ok: true,
        sector: def,
        cost: def.cost,
        unlockedSectors: this.unlockedSectors.size,
        expandedSectors: this.unlockedSectors.size - CORE_SECTOR_IDS.length
      };
    }
    getExpandableSectors({ adjacentOnly = false } = {}) {
      const list = [];
      for (const sec of LAND_SECTORS) {
        if (this.unlockedSectors.has(sec.id)) continue;
        const check = this.canExpandSector(sec.sx, sec.sy);
        if (adjacentOnly && !check.adjacent) continue;
        list.push(check);
      }
      list.sort((a, b) => {
        if (a.ok !== b.ok) return a.ok ? -1 : 1;
        if (a.adjacent !== b.adjacent) return a.adjacent ? -1 : 1;
        if (a.def.reqTier !== b.def.reqTier) return a.def.reqTier - b.def.reqTier;
        return a.cost - b.cost;
      });
      return list;
    }
    tileAt(x, y) {
      if (x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE) return null;
      return this.grid[y * GRID_SIZE + x];
    }
    isAdjacentToWater(x, y) {
      for (const [dx, dy] of DIRS) {
        const n = this.tileAt(x + dx, y + dy);
        if (n && n.terrain === "water") return true;
      }
      return false;
    }
    isAdjacentToRoad(x, y) {
      for (const [dx, dy] of DIRS) {
        const n = this.tileAt(x + dx, y + dy);
        if (n && n.building && (FACILITY_MAP[n.building.id].isRoad || n.building.id === "city_hall")) {
          return true;
        }
      }
      return false;
    }
    drainEvents() {
      if (!this.events.length) return [];
      const copy = this.events;
      this.events = [];
      return copy;
    }
    // ============ 建造、升级与拆除 ============
    // 返回晋升至指定市长等级尚缺的具体条件提示（让玩家随时清楚如何解锁高阶建筑）
    getTierUnlockHint(reqTier) {
      const target = MAYOR_TIERS[Math.max(0, Math.min(MAYOR_TIERS.length - 1, reqTier - 1))];
      if (!target || this.mayorTier >= reqTier) return "";
      const gaps = [];
      if (this.stats.population < target.popReq) {
        gaps.push(`\u4EBA\u53E3 ${Math.round(this.stats.population)}/${target.popReq}`);
      }
      if (this.stats.happiness < target.happyReq) {
        gaps.push(`\u5E78\u798F ${Math.round(this.stats.happiness)}%/${target.happyReq}%`);
      }
      if (target.facilityReq) {
        const missing = target.facilityReq.filter((id) => (this.stats.counts[id] || 0) < 1);
        if (missing.length) {
          gaps.push(`\u9700\u5EFA${missing.map((id) => {
            var _a;
            return ((_a = FACILITY_MAP[id]) == null ? void 0 : _a.short) || id;
          }).join("+")}`);
        }
      }
      return gaps.length ? `\u9700\u5347\u81F3 Lv.${reqTier}\uFF08${gaps.join(" \xB7 ")}\uFF09` : `\u9700\u664B\u5347\u81F3 Lv.${reqTier} \u5E02\u957F\u89E3\u9501`;
    }
    canBuild(x, y, facilityId, opts = {}) {
      const def = FACILITY_MAP[facilityId];
      if (!def) return { ok: false, reason: "\u672A\u77E5\u8BBE\u65BD" };
      const tile = this.tileAt(x, y);
      if (!tile) return { ok: false, reason: "\u8D85\u51FA\u57CE\u5E02\u8303\u56F4" };
      if (!tile.unlocked) return { ok: false, reason: "\u8BE5\u5730\u5757\u5C1A\u672A\u6269\u5EFA\u89E3\u9501\uFF0C\u8BF7\u5148\u6269\u5EFA\u9886\u571F" };
      const rawElevation = def.supportsElevation ? opts && Number.isFinite(opts.elevation) ? clamp(Math.round(opts.elevation), -10, 10) : def.defaultElevation || 0 : 0;
      const isBridge = tile.terrain === "water";
      const elevation = isBridge && rawElevation < 0 ? 0 : rawElevation;
      if (isBridge && !def.canBridgeWater) {
        return { ok: false, reason: "\u6C34\u57DF\u4E0D\u53EF\u76F4\u63A5\u5EFA\u9020\uFF08\u9053\u8DEF/\u9AD8\u901F/\u8F68\u4EA4\u53EF\u67B6\u6865\u8DE8\u8D8A\uFF09" };
      }
      if (def.tier > this.mayorTier) {
        return { ok: false, reason: this.getTierUnlockHint(def.tier) };
      }
      if (def.unique) {
        const exists = this.grid.some((t) => t.building && t.building.id === facilityId);
        if (exists) return { ok: false, reason: `${def.name} \u5168\u57CE\u4EC5\u53EF\u5EFA 1 \u5EA7` };
      }
      let cost = def.cost + (isBridge ? def.bridgeSurcharge || 35 : 0);
      if (def.supportsElevation && elevation !== 0 && !isBridge) {
        cost += elevation > 0 ? 15 : 25;
      }
      let useTrackOverlay = false;
      let promoteTrackToOverlay = false;
      let updateTrackOverlayElevation = false;
      let isLevelCrossing = false;
      if (tile.building) {
        const curDef = FACILITY_MAP[tile.building.id];
        if (tile.building.id === "road" && (facilityId === "avenue" || facilityId === "highway")) {
          cost = Math.max(10, def.cost - FACILITY_MAP.road.cost) + (isBridge ? 10 : 0);
        } else if (tile.building.id === "avenue" && facilityId === "highway") {
          cost = Math.max(15, def.cost - FACILITY_MAP.avenue.cost);
        } else if (def.isTrack && (curDef == null ? void 0 : curDef.isRoad)) {
          if (tile.trackOverlay) {
            if (tile.trackOverlay.id === facilityId) {
              if (isBridge && rawElevation < 0) {
                return { ok: false, reason: "\u8DE8\u6CB3\u5927\u6865\u6BB5\u4E0D\u53EF\u5207\u6362\u4E3A\u5730\u4E0B\u96A7\u9053" };
              }
              if ((tile.trackOverlay.elevation || 0) === elevation) {
                return { ok: false, reason: "\u8BE5\u5730\u5757\u5DF2\u662F\u76F8\u540C\u8BBE\u65BD" };
              }
              cost = 20;
              updateTrackOverlayElevation = true;
            } else {
              return { ok: false, reason: "\u8BE5\u8DEF\u6BB5\u5DF2\u6709\u8F68\u4EA4\u4EA4\u53C9\u8DE8\u8D8A" };
            }
          } else {
            useTrackOverlay = true;
          }
          isLevelCrossing = (tile.building.elevation || 0) === 0 && elevation === 0;
        } else if (def.isRoad && (curDef == null ? void 0 : curDef.isTrack) && !tile.trackOverlay) {
          promoteTrackToOverlay = true;
          isLevelCrossing = elevation === 0 && (tile.building.elevation || 0) === 0;
        } else if (def.isTrack && (curDef == null ? void 0 : curDef.isTrack) && def.trackType !== curDef.trackType) {
          if (tile.trackOverlay) {
            if (tile.trackOverlay.id === facilityId) {
              if (isBridge && rawElevation < 0) {
                return { ok: false, reason: "\u8DE8\u6CB3\u5927\u6865\u6BB5\u4E0D\u53EF\u5207\u6362\u4E3A\u5730\u4E0B\u96A7\u9053" };
              }
              if ((tile.trackOverlay.elevation || 0) === elevation) {
                return { ok: false, reason: "\u8BE5\u5730\u5757\u5DF2\u662F\u76F8\u540C\u8BBE\u65BD" };
              }
              cost = 20;
              updateTrackOverlayElevation = true;
            } else {
              return { ok: false, reason: "\u8BE5\u5730\u5757\u5DF2\u6709\u53CC\u8F68\u4EA4\u6C47" };
            }
          } else {
            useTrackOverlay = true;
          }
        } else if (tile.building.id === facilityId && (!def.supportsElevation || (tile.building.elevation || 0) === elevation)) {
          return { ok: false, reason: "\u8BE5\u5730\u5757\u5DF2\u662F\u76F8\u540C\u8BBE\u65BD" };
        } else if (tile.building.id === facilityId && def.supportsElevation && (tile.building.elevation || 0) !== elevation) {
          if (isBridge && rawElevation < 0) {
            return { ok: false, reason: "\u8DE8\u6CB3\u5927\u6865\u6BB5\u4E0D\u53EF\u5207\u6362\u4E3A\u5730\u4E0B\u96A7\u9053" };
          }
          cost = 20;
        } else {
          return { ok: false, reason: "\u5730\u5757\u5DF2\u6709\u5EFA\u7B51\uFF0C\u8BF7\u5148\u62C6\u9664" };
        }
      }
      if (this.cash < cost) {
        return { ok: false, reason: `\u8D44\u91D1\u4E0D\u8DB3\uFF08\u9700\u8981 $${cost}\uFF09`, cost };
      }
      const waterfrontBonus = !!(def.waterfrontBonusGen && this.isAdjacentToWater(x, y));
      return {
        ok: true,
        cost,
        waterfrontBonus,
        isBridge,
        elevation,
        useTrackOverlay,
        promoteTrackToOverlay,
        updateTrackOverlayElevation,
        isLevelCrossing
      };
    }
    build(x, y, facilityId, opts = {}) {
      const check = this.canBuild(x, y, facilityId, opts);
      if (!check.ok) return { ok: false, reason: check.reason };
      const def = FACILITY_MAP[facilityId];
      const tile = this.tileAt(x, y);
      this.cash -= check.cost;
      if (!check.updateTrackOverlayElevation) {
        this.totalBuilt += 1;
      }
      const popBefore = this.stats.population;
      const builtObj = this._makeBuilding(facilityId, 1, check.elevation);
      builtObj.isBridge = !!check.isBridge;
      if (def.zone === "R") builtObj.pop = def.popCap ? def.popCap[0] : 30;
      if (def.zone === "C" || def.zone === "I") builtObj.jobs = 12;
      if (check.updateTrackOverlayElevation && tile.trackOverlay) {
        tile.trackOverlay.elevation = check.elevation;
      } else if (check.useTrackOverlay) {
        tile.trackOverlay = builtObj;
      } else {
        if (check.promoteTrackToOverlay && tile.building) {
          tile.trackOverlay = tile.building;
        }
        tile.building = builtObj;
      }
      const firstKnowledgeUnlock = this.unlockKnowledge(facilityId);
      this.recompute();
      this._syncAmbientEntities();
      const popDelta = Math.max(0, this.stats.population - popBefore);
      const style = BUILDING_STYLES[facilityId];
      this.events.push({
        type: "build",
        x,
        y,
        idx: tile.idx,
        facilityId,
        cost: check.cost,
        color: def.color,
        isRoad: !!(def.isRoad || def.isTrack),
        isTrack: !!def.isTrack,
        isBridge: !!check.isBridge,
        isLevelCrossing: !!check.isLevelCrossing,
        elevation: check.elevation || 0,
        popDelta,
        powerGen: def.powerGen || 0,
        waterGen: (def.waterGen || 0) + (check.waterfrontBonus ? def.waterfrontBonusGen || 0 : 0),
        networkPulse: def.powerGen ? "power" : def.waterGen ? "water" : null,
        soundKind: style ? style.sound : null,
        firstKnowledgeUnlock
      });
      if (builtObj.synergies && builtObj.synergies.length) {
        const synLabels = {
          "15min": "\u2728 15\u5206\u949F\u751F\u6D3B\u5708\uFF01",
          tod: "\u{1F68C} TOD \u8F68\u4EA4\u8D4B\u80FD\uFF01",
          greenbelt: "\u{1F333} \u7EFF\u80BA\u9694\u79BB\u751F\u6548\uFF01",
          waterfront: "\u{1F30A} \u6EE8\u6C34\u666F\u89C2\u6EA2\u4EF7\uFF01",
          innovation: "\u{1F52C} \u79D1\u521B\u96F6\u78B3\u8F6C\u578B\uFF01"
        };
        const topSyn = builtObj.synergies[0];
        if (synLabels[topSyn]) {
          this.events.push({ type: "synergy", x, y, label: synLabels[topSyn], color: def.accent || "#34D399" });
        }
      }
      this._checkUrbanDiscoveries();
      this._checkTierUps();
      return {
        ok: true,
        tile,
        cost: check.cost,
        waterfrontBonus: check.waterfrontBonus,
        isBridge: !!check.isBridge,
        isLevelCrossing: !!check.isLevelCrossing,
        elevation: check.elevation || 0,
        firstKnowledgeUnlock
      };
    }
    grantBonus(amount, title = "\u5E02\u653F\u4E13\u9879\u5956\u52B1", bills = 0) {
      const val = Math.max(0, Math.round(amount || 0));
      const bVal = Math.max(0, Math.round(bills || 0));
      if (!val && !bVal) return { ok: false };
      this.cash += val;
      this.totalEarned += val;
      this.cityBills = (this.cityBills || 50) + bVal;
      const [hx, hy] = this.stats.cityHallPos;
      this.events.push({ type: "questClaim", title, reward: val, bills: bVal, hallX: hx, hallY: hy });
      return { ok: true, reward: val, bills: bVal };
    }
    // 批量确认拖拽道路/高速/轨交走廊（支持直线/曲线 + 跨河架桥 + 高架/地下标高！）
    buildRoadLine(cells, facilityId = "road", opts = {}) {
      if (!Array.isArray(cells) || !cells.length) return { ok: false, built: 0, cost: 0 };
      let built = 0;
      let totalCost = 0;
      for (const c of cells) {
        const res = this.build(c.x, c.y, facilityId, opts);
        if (res.ok) {
          built += 1;
          totalCost += res.cost || 0;
        }
      }
      return { ok: built > 0, built, cost: totalCost };
    }
    bulldoze(x, y) {
      const tile = this.tileAt(x, y);
      if (!tile || !tile.building && !tile.trackOverlay) return { ok: false, reason: "\u8BE5\u5730\u5757\u6CA1\u6709\u5EFA\u7B51" };
      if (tile.trackOverlay) {
        const tDef = FACILITY_MAP[tile.trackOverlay.id];
        const refund2 = Math.round(((tDef == null ? void 0 : tDef.cost) || 60) * 0.5);
        tile.trackOverlay = null;
        this.cash += refund2;
        this.recompute();
        this._syncAmbientEntities();
        this.events.push({ type: "bulldoze", x, y, idx: tile.idx, refund: refund2, facilityId: (tDef == null ? void 0 : tDef.id) || "metro_track" });
        return { ok: true, refund: refund2 };
      }
      const def = FACILITY_MAP[tile.building.id];
      if (def.indestructible) return { ok: false, reason: `${def.name} \u4E0D\u53EF\u62C6\u9664` };
      const refund = Math.round(def.cost * 0.5);
      tile.building = null;
      this.cash += refund;
      this.recompute();
      this._syncAmbientEntities();
      this.events.push({ type: "bulldoze", x, y, idx: tile.idx, refund, facilityId: def.id });
      return { ok: true, refund };
    }
    getUpgradeInfo(x, y) {
      const tile = this.tileAt(x, y);
      if (!tile || !tile.building) return { canUpgrade: false, reason: "\u65E0\u5EFA\u7B51" };
      const b = tile.building;
      const def = FACILITY_MAP[b.id];
      if (b.id === "road") {
        const cost = Math.max(10, FACILITY_MAP.avenue.cost - FACILITY_MAP.road.cost);
        if (this.mayorTier < FACILITY_MAP.avenue.tier) {
          return { canUpgrade: false, reason: `\u9700\u5E02\u957F Lv.${FACILITY_MAP.avenue.tier} \u5347\u7EA7\u6797\u836B\u9053`, cost, upgradeToAvenue: true };
        }
        return { canUpgrade: this.cash >= cost, cost, reason: this.cash >= cost ? "" : "\u8D44\u91D1\u4E0D\u8DB3", upgradeToAvenue: true };
      }
      if (b.level >= 3) return { canUpgrade: false, reason: "\u5DF2\u8FBE\u6700\u9AD8 Lv.3" };
      if (b.id === "city_hall") {
        const cost = b.level === 1 ? 800 : 1800;
        const reqTier = b.level === 1 ? 2 : 3;
        if (this.mayorTier < reqTier) return { canUpgrade: false, reason: `\u9700\u5E02\u957F Lv.${reqTier}`, cost };
        return { canUpgrade: this.cash >= cost, cost, reason: this.cash >= cost ? "" : "\u8D44\u91D1\u4E0D\u8DB3" };
      }
      if (def.zone) {
        if (!b.hasRoad || !b.powered || !b.watered) {
          return { canUpgrade: false, reason: "\u9700\u5148\u63A5\u901A\u9053\u8DEF\u3001\u7535\u529B\u4E0E\u4F9B\u6C34" };
        }
        const cost = b.level === 1 ? 160 : 380;
        return { canUpgrade: this.cash >= cost, cost, reason: this.cash >= cost ? "" : "\u8D44\u91D1\u4E0D\u8DB3" };
      }
      return { canUpgrade: false, reason: "\u8BE5\u8BBE\u65BD\u65E0\u9700\u5347\u7EA7" };
    }
    upgradeBuilding(x, y) {
      const info = this.getUpgradeInfo(x, y);
      if (!info.canUpgrade) return { ok: false, reason: info.reason };
      const tile = this.tileAt(x, y);
      const b = tile.building;
      if (info.upgradeToAvenue && b.id === "road") {
        return this.build(x, y, "avenue");
      }
      this.cash -= info.cost;
      b.level += 1;
      b.growth = 0;
      const def = FACILITY_MAP[b.id];
      if (def.zone === "R") b.pop = Math.max(b.pop, Math.round(def.popCap[b.level - 1] * 0.65));
      if (def.zone === "C" || def.zone === "I") {
        b.jobs = Math.max(b.jobs, Math.round(def.jobsCap[b.level - 1] * 0.65));
      }
      this.recompute();
      this._syncAmbientEntities();
      this.events.push({ type: "upgrade", x, y, idx: tile.idx, level: b.level, cost: info.cost });
      this._checkUrbanDiscoveries();
      this._checkTierUps();
      return { ok: true, level: b.level, cost: info.cost };
    }
    // 直接调整已铺设轨道的标高（-10m 地下隧道 / 0m 地面线·平交道口 / +10m 高架桥），支持单层轨道与公铁交叉道口！
    setTrackElevation(x, y, elevation) {
      const tile = this.tileAt(x, y);
      if (!tile || !tile.building && !tile.trackOverlay) return { ok: false, reason: "\u8BE5\u5730\u5757\u6CA1\u6709\u8F68\u9053" };
      const bDef = tile.building ? FACILITY_MAP[tile.building.id] : null;
      const oDef = tile.trackOverlay ? FACILITY_MAP[tile.trackOverlay.id] : null;
      const target = (bDef == null ? void 0 : bDef.isTrack) && bDef.supportsElevation ? tile.building : (oDef == null ? void 0 : oDef.isTrack) && oDef.supportsElevation ? tile.trackOverlay : null;
      if (!target) {
        return { ok: false, reason: "\u4EC5\u8F68\u9053\u8BBE\u65BD\u652F\u6301\u6807\u9AD8\u5207\u6362" };
      }
      const def = FACILITY_MAP[target.id];
      const targetElev = elevation > 0 ? 10 : elevation < 0 ? -10 : 0;
      if ((tile.terrain === "water" || target.isBridge) && targetElev < 0) {
        return { ok: false, reason: "\u8DE8\u6CB3\u5927\u6865\u6BB5\u4E0D\u53EF\u5207\u6362\u4E3A\u5730\u4E0B\u96A7\u9053" };
      }
      if ((target.elevation || 0) === targetElev) {
        return { ok: false, reason: "\u5F53\u524D\u5DF2\u5904\u4E8E\u8BE5\u6807\u9AD8" };
      }
      const cost = 20;
      if (this.cash < cost) {
        return { ok: false, reason: `\u8D44\u91D1\u4E0D\u8DB3\uFF08\u6539\u5EFA\u6807\u9AD8\u9700 $${cost}\uFF09` };
      }
      this.cash -= cost;
      target.elevation = targetElev;
      this.recompute();
      this._syncAmbientEntities();
      this.events.push({
        type: "build",
        x,
        y,
        idx: tile.idx,
        facilityId: target.id,
        cost,
        color: def.color,
        isRoad: true,
        isTrack: true,
        isBridge: !!target.isBridge,
        elevation: targetElev,
        soundKind: "road"
      });
      return { ok: true, elevation: targetElev, cost };
    }
    // ============ 建筑专属特色交互：产业环保滤网、文娱盛会、应急纾困与城市知识问答 ============
    installEcoFilter(x, y) {
      const tile = this.tileAt(x, y);
      if (!tile || !tile.building || tile.building.id !== "industrial") {
        return { ok: false, reason: "\u4EC5\u4EA7\u4E1A\u56ED\u652F\u6301\u5B89\u88C5\u73AF\u4FDD\u6EE4\u7F51" };
      }
      const b = tile.building;
      if (b.ecoFilter) return { ok: false, reason: "\u5DF2\u914D\u5907\u9AD8\u6548\u73AF\u4FDD\u6EE4\u7F51" };
      const cost = 120;
      if (this.cash < cost) return { ok: false, reason: `\u8D44\u91D1\u4E0D\u8DB3\uFF08\u9700\u8981 $${cost}\uFF09` };
      this.cash -= cost;
      b.ecoFilter = true;
      this.recompute();
      this.events.push({ type: "ecoFilter", x, y, idx: tile.idx, cost });
      this._checkUrbanDiscoveries();
      return { ok: true, cost };
    }
    hostFestival(x, y) {
      const tile = this.tileAt(x, y);
      const festIds = ["stadium", "plaza", "water_park", "sports_arena"];
      if (!tile || !tile.building || !festIds.includes(tile.building.id)) {
        return { ok: false, reason: "\u4EC5\u5E02\u6C11\u5E7F\u573A\u3001\u6C34\u4E0A\u4E50\u56ED\u3001\u7ADE\u6280\u573A\u4E0E\u4F53\u80B2\u4E2D\u5FC3\u652F\u6301\u4E3E\u529E\u57CE\u5E02\u76DB\u4F1A" };
      }
      if (this.festivalCooldown > 0) {
        return { ok: false, reason: `\u76DB\u4F1A\u7B79\u5907\u51B7\u5374\u4E2D\uFF08\u8FD8\u5269 ${this.festivalCooldown} \u65E5\uFF09` };
      }
      const cost = 180;
      if (this.cash < cost) return { ok: false, reason: `\u8D44\u91D1\u4E0D\u8DB3\uFF08\u9700\u8981 $${cost}\uFF09` };
      this.cash -= cost;
      this.festivalCooldown = 5;
      this.activeBuffs.push({ daysLeft: 3, incomeMult: 1.25, happyBonus: 8 });
      this.recompute();
      const def = FACILITY_MAP[tile.building.id];
      this.events.push({ type: "festival", x, y, idx: tile.idx, cost, name: def.name });
      return { ok: true, cost };
    }
    applyBailout() {
      if (this.cash > 0) return { ok: false, reason: "\u5F53\u524D\u8D22\u653F\u76C8\u4F59\uFF0C\u65E0\u9700\u5E02\u8BAE\u4F1A\u7EBE\u56F0" };
      const grant = 1200;
      this.cash += grant;
      this.deficitDays = 0;
      this.bailoutCount += 1;
      for (const p of POLICIES) {
        if (p.upkeep >= 40) this.policies[p.id] = false;
      }
      this.recompute();
      this.events.push({
        type: "toast",
        text: `\u5E02\u8BAE\u4F1A\u7D27\u6025\u7EBE\u56F0 +$${grant.toLocaleString()}`,
        color: "#34D399",
        sub: "\u5DF2\u81EA\u52A8\u524A\u51CF\u9AD8\u8017\u6CD5\u4EE4\u652F\u51FA\uFF0C\u8BF7\u4F18\u5148\u7A33\u5B9A\u65E5\u51C0\u6536\u5165\uFF01"
      });
      return { ok: true, grant };
    }
    unlockKnowledge(facilityId) {
      if (!CITY_KNOWLEDGE[facilityId]) return false;
      if (this.unlockedKnowledge.includes(facilityId)) return false;
      this.unlockedKnowledge.push(facilityId);
      return true;
    }
    getScholarInfo() {
      const count = this.unlockedKnowledge.length;
      const rank = getScholarRank(count);
      return {
        unlocked: count,
        total: Object.keys(CITY_KNOWLEDGE).length,
        discoveries: this.discoveries.length,
        totalDiscoveries: URBAN_DISCOVERIES.length,
        solvedQuizzes: this.solvedQuizzes.length,
        totalQuizzes: KNOWLEDGE_QUIZZES.length,
        rank
      };
    }
    answerQuiz(quizId, optionIndex) {
      const quiz = KNOWLEDGE_QUIZZES.find((q) => q.id === quizId);
      if (!quiz) return { ok: false, correct: false, reason: "\u9898\u76EE\u4E0D\u5B58\u5728" };
      const correct = optionIndex === quiz.answer;
      if (!correct) {
        return { ok: true, correct: false, explain: quiz.explain, reward: 0 };
      }
      const alreadySolved = this.solvedQuizzes.includes(quizId);
      let reward = 0;
      if (!alreadySolved) {
        this.solvedQuizzes.push(quizId);
        reward = 200;
        this.grantBonus(reward, "\u57CE\u89C4\u77E5\u8BC6\u5956\u5B66\u91D1", 1);
        this.recompute();
      }
      return { ok: true, correct: true, explain: quiz.explain, reward, alreadySolved };
    }
    // 实时放置蓝图协同预览（放置前告诉玩家与周围地块的联动加分或邻避警告）
    previewPlacementSynergies(x, y, facilityId) {
      var _a;
      const def = FACILITY_MAP[facilityId];
      const tags = [];
      if (!def) return { tags };
      if (def.waterfrontBonusGen && this.isAdjacentToWater(x, y)) {
        tags.push({ text: `\u{1F30A} \u6EE8\u6C34\u6D77\u7EF5\u53D6\u6C34 +${def.waterfrontBonusGen} kL`, color: "#38BDF8", kind: "good", tx: x, ty: y });
      } else if (["residential", "villa", "park", "plaza", "water_park", "aquarium", "grand_hotel"].includes(facilityId) && this.isAdjacentToWater(x, y)) {
        tags.push({ text: "\u{1F30A} \u6EE8\u6C34\u666F\u89C2 +12\u5730\u4EF7", color: "#38BDF8", kind: "good", tx: x, ty: y });
      }
      const idx = y * GRID_SIZE + x;
      if ((facilityId === "residential" || facilityId === "villa") && idx >= 0 && idx < this.grid.length) {
        const svcs = (this.fields.fire[idx] > 0.18 ? 1 : 0) + (this.fields.police[idx] > 0.18 ? 1 : 0) + (this.fields.health[idx] > 0.18 ? 1 : 0) + (this.fields.edu[idx] > 0.18 ? 1 : 0) + (this.fields.park[idx] > 0.18 ? 1 : 0) + (this.fields.transit[idx] > 0.18 ? 1 : 0);
        if (svcs >= 3) {
          tags.push({ text: "\u2728 15\u5206\u949F\u751F\u6D3B\u5708 +15%\u5730\u4EF7", color: "#34D399", kind: "good", tx: x, ty: y });
        }
        if (this.fields.pollution[idx] > 5) {
          tags.push({ text: "\u26A0 \u5468\u8FB9\u6709\u6C61\u67D3\uFF0C\u5EFA\u8BAE\u8FDC\u79BB\u5DE5\u4E1A", color: "#F59E0B", kind: "warn", tx: x, ty: y });
        }
      }
      if ((facilityId === "commercial" || facilityId === "residential" || facilityId === "villa") && idx >= 0 && idx < this.grid.length) {
        if (this.fields.transit[idx] > 0.18) {
          tags.push({ text: "\u{1F68C} TOD \u516C\u4EA4\u8D4B\u80FD +22%\u5546\u5708", color: "#38BDF8", kind: "good", tx: x, ty: y });
        }
      }
      if (def.pollution && def.radius) {
        let hitRes = 0;
        let hitTarget = null;
        const rCeil = Math.ceil(def.radius);
        for (let yy = Math.max(0, y - rCeil); yy <= Math.min(MAX_GRID_SIZE - 1, y + rCeil); yy++) {
          for (let xx = Math.max(0, x - rCeil); xx <= Math.min(MAX_GRID_SIZE - 1, x + rCeil); xx++) {
            const t = this.tileAt(xx, yy);
            if (!t || !t.building || t.building.id !== "residential" && t.building.id !== "villa") continue;
            if (Math.hypot(xx - x, yy - y) <= def.radius) {
              hitRes += 1;
              if (!hitTarget) hitTarget = t;
            }
          }
        }
        if (hitRes > 0) {
          tags.push({
            text: `\u26A0 \u90BB\u907F\u8B66\u544A\uFF1A\u70DF\u5C18\u6CE2\u53CA ${hitRes} \u5904\u4F4F\u5B85`,
            color: "#F59E0B",
            kind: "warn",
            tx: hitTarget.x,
            ty: hitTarget.y
          });
        }
      }
      if (def.scrub && def.radius) {
        let scrubbed = null;
        const rCeil = Math.ceil(def.radius + 1.2);
        for (let yy = Math.max(0, y - rCeil); yy <= Math.min(MAX_GRID_SIZE - 1, y + rCeil) && !scrubbed; yy++) {
          for (let xx = Math.max(0, x - rCeil); xx <= Math.min(MAX_GRID_SIZE - 1, x + rCeil); xx++) {
            const t = this.tileAt(xx, yy);
            if (!t || !t.building) continue;
            const td = FACILITY_MAP[t.building.id];
            if (td.pollution && Math.hypot(xx - x, yy - y) <= def.radius + 1.2) {
              scrubbed = t;
              break;
            }
          }
        }
        if (scrubbed) {
          tags.push({ text: "\u{1F333} \u7EFF\u80BA\u9694\u79BB\uFF1A\u5F3A\u529B\u51C0\u5316\u70DF\u5C18", color: "#4ADE80", kind: "good", tx: scrubbed.x, ty: scrubbed.y });
        }
      }
      if (def.isUniversity) {
        let indCount = 0;
        let firstInd = null;
        for (const t of this.grid) {
          if (t.building && t.building.id === "industrial") {
            indCount += 1;
            if (!firstInd) firstInd = t;
          }
        }
        if (indCount > 0) {
          tags.push({
            text: `\u{1F52C} \u79D1\u521B\u5347\u7EA7 ${indCount} \u5EA7\u4EA7\u4E1A\u56ED\uFF01`,
            color: "#A78BFA",
            kind: "good",
            tx: firstInd.x,
            ty: firstInd.y
          });
        }
      } else if (def.serviceType && def.radius) {
        let cov = 0;
        let firstCov = null;
        const rCeil = Math.ceil(def.radius);
        for (let yy = Math.max(0, y - rCeil); yy <= Math.min(MAX_GRID_SIZE - 1, y + rCeil); yy++) {
          for (let xx = Math.max(0, x - rCeil); xx <= Math.min(MAX_GRID_SIZE - 1, x + rCeil); xx++) {
            const t = this.tileAt(xx, yy);
            if (!t || !t.building) continue;
            const td = FACILITY_MAP[t.building.id];
            if (td.zone && Math.hypot(xx - x, yy - y) <= def.radius) {
              cov += 1;
              if (!firstCov) firstCov = t;
            }
          }
        }
        if (cov > 0) {
          tags.push({
            text: `${((_a = BUILDING_STYLES[facilityId]) == null ? void 0 : _a.badge) || "\u{1F3DB}"} \u8986\u76D6 ${cov} \u5904\u5206\u533A\u5EFA\u7B51`,
            color: def.color,
            kind: "good",
            tx: firstCov.x,
            ty: firstCov.y
          });
        }
      }
      if (facilityId === "wind_turbine" || facilityId === "solar_plant" || facilityId === "fusion_dome" || facilityId === "substation") {
        tags.push({
          text: facilityId === "substation" ? "\u{1F50C} \u96F6\u78B3\u4F9B\u7535 \xB7 \u5546\u5DE5\u589E\u7A0E +10%" : "\u{1F33F} \u96F6\u78B3\u6E05\u6D01\u7EFF\u7535",
          color: "#34D399",
          kind: "good",
          tx: x,
          ty: y
        });
      }
      return { tags: tags.slice(0, 3) };
    }
    // 为每栋建筑生成定制化特化检视面板数据（驱动 9 类建筑专属工作室 UX）
    getBuildingInspectorData(x, y) {
      const tile = this.tileAt(x, y);
      if (!tile || !tile.building) return null;
      const b = tile.building;
      const def = FACILITY_MAP[b.id];
      const style = BUILDING_STYLES[b.id] || { arch: def.name, badge: "\u{1F3DB}", theme: def.color, soft: "#0F172A", uxRole: "service" };
      const lvIdx = clamp((b.level || 1) - 1, 0, 2);
      const archName = b.id === "industrial" && b.cleanTech ? style.lvArch[2] : style.lvArch ? style.lvArch[lvIdx] || style.arch : style.arch;
      const idx = tile.idx;
      const services = {
        fire: this.fields.fire[idx] > 0.18,
        police: this.fields.police[idx] > 0.18,
        health: this.fields.health[idx] > 0.18,
        edu: this.fields.edu[idx] > 0.18,
        park: this.fields.park[idx] > 0.18,
        transit: this.fields.transit[idx] > 0.18
      };
      const synNames = {
        "15min": "\u272815\u5206\u949F\u751F\u6D3B\u5708",
        tod: "\u{1F68C}TOD\u516C\u4EA4",
        greenbelt: "\u{1F333}\u7EFF\u80BA\u9694\u79BB",
        waterfront: "\u{1F30A}\u6EE8\u6C34\u6EA2\u4EF7",
        innovation: "\u{1F52C}\u96F6\u78B3\u79D1\u521B"
      };
      const synergyBadges = (b.synergies || []).map((s) => synNames[s]).filter(Boolean);
      let quote = def.desc;
      if (b.id === "residential" || b.id === "villa") {
        if (!b.powered || !b.watered || !b.hasRoad) quote = "\u300C\u5FEB\u5E2E\u6211\u4EEC\u901A\u6C34\u7535\u9053\u8DEF\u5427\uFF0C\u5E02\u6C11\u6B63\u7B49\u7740\u642C\u8FDB\u6765\uFF01\u300D";
        else if (b.pollution > 8) quote = "\u300C\u9644\u8FD1\u5DE5\u4E1A\u70DF\u5C18\u504F\u5927\uFF0C\u79CD\u7247\u516C\u56ED\u505A\u7EFF\u80BA\u9694\u79BB\u4F1A\u8212\u670D\u5F88\u591A\uFF01\u300D";
        else if ((b.synergies || []).includes("15min")) quote = "\u300C\u4E0B\u697C\u8D70\u51E0\u6B65\u5C31\u6709\u516C\u56ED\u3001\u5B66\u6821\u548C\u5546\u94FA\uFF0C15\u5206\u949F\u751F\u6D3B\u5708\u771F\u5B9C\u5C45\uFF01\u300D";
        else if (b.id === "villa") quote = "\u300C\u79C1\u4EAB\u5EAD\u9662\u6CF3\u6C60\u592A\u60EC\u610F\u4E86\uFF0C\u7D27\u90BB\u6D77\u6E7E\u6216\u516C\u56ED\u66F4\u663E\u5C0A\u8D35\uFF01\u300D";
        else if (b.level >= 3) quote = "\u300C\u7A7A\u4E2D\u82B1\u56ED\u4F4F\u5B85\u89C6\u91CE\u4E00\u6D41\uFF0C\u5168\u57CE\u4EBA\u90FD\u7FA1\u6155\u6211\u4EEC\u5C0F\u533A\uFF01\u300D";
        else quote = "\u300C\u793E\u533A\u5F88\u6E29\u99A8\uFF0C\u82E5\u518D\u8986\u76D6\u6D88\u9632/\u516C\u56ED/\u5B66\u6821\u5C31\u80FD\u66F4\u5FEB\u5347\u7EA7\u9AD8\u697C\uFF01\u300D";
      } else if (b.id === "commercial") {
        if (services.transit) quote = "\u300C\u516C\u4EA4\u67A2\u7EBD\u6E90\u6E90\u4E0D\u65AD\u9001\u6765\u5BA2\u6D41\uFF0C\u5546\u5708\u8425\u4E1A\u989D\u5927\u6DA8 +22%\uFF01\u300D";
        else quote = "\u300C\u7D27\u90BB\u516C\u4EA4\u67A2\u7EBD\u6216\u80B2\u624D\u5B66\u6821\u80FD\u663E\u8457\u63D0\u5347\u5BA2\u5355\u4EF7\u4E0E\u7A0E\u6536\uFF01\u300D";
      } else if (b.id === "industrial") {
        if (b.cleanTech) quote = "\u300C\u7406\u5DE5\u5B66\u9662\u8D4B\u80FD\u8F6C\u578B\uFF01\u96F6\u78B3\u79D1\u521B\u8C37\u4EA7\u7A0E +28% \u4E14\u51E0\u4E4E\u65E0\u70DF\u5C18\u3002\u300D";
        else if (b.ecoFilter) quote = "\u300C\u73AF\u4FDD\u6EE4\u7F51\u7A33\u5B9A\u8FD0\u8F6C\u4E2D\uFF0C\u5468\u8FB9\u7A7A\u6C14\u6E05\u65B0\u4E86\u8BB8\u591A\uFF01\u300D";
        else quote = "\u300C\u4F20\u7EDF\u5DE5\u5382\u4EA7\u7A0E\u9AD8\u4F46\u6709\u70DF\u5C18\uFF0C\u53EF\u88C5\u73AF\u4FDD\u6EE4\u7F51\u6216\u5EFA\u5927\u5B66\u5347\u7EA7\u79D1\u521B\uFF01\u300D";
      } else if (b.id === "water_pump" || b.id === "water_plant") {
        const wfAdd = def.waterfrontBonusGen || 45;
        quote = this.isAdjacentToWater(x, y) ? `\u300C\u7D27\u90BB\u5929\u7136\u6C34\u5CB8\u53D6\u6C34\uFF0C\u6D77\u7EF5\u589E\u4EA7 +${wfAdd} kL \u5DF2\u5168\u901F\u6FC0\u6D3B\uFF01\u300D` : `\u300C\u82E5\u79FB\u81F3\u6CB3\u6D41\u6216\u6D77\u6E7E\u5CB8\u8FB9\uFF0C\u8FD8\u53EF\u989D\u5916\u6FC0\u6D3B +${wfAdd} kL \u6EE8\u6C34\u589E\u4EA7\uFF01\u300D`;
      } else if (b.id === "substation") {
        quote = "\u300C\u9AD8\u538B\u53D8\u7535\u7A33\u538B\u8FD0\u884C\u4E2D\uFF0C\u5468\u8FB9 3.8 \u683C\u5546\u4E1A\u4E0E\u4EA7\u4E1A\u7A0E\u6536\u989D\u5916 +10%\uFF01\u300D";
      } else if (b.id === "rail_hub") {
        quote = `\u300C\u5E02\u4E2D\u5FC3\u706B\u8F66\u7AD9\u65E5\u5747\u5BA2\u6D41 ${this.stats.transitRidership} \u4EBA\u6B21\uFF01\u8FDE\u63A5\u8DE8\u6CB3\u53CC\u5411\u94C1\u8DEF\u53EF\u5927\u5E45\u62C9\u52A8\u5168\u57CE\u5546\u65C5\uFF01\u300D`;
      } else if (b.id === "metro_station") {
        quote = "\u300C\u9AD8\u67B6\u8F7B\u8F68\u6362\u4E58\u7AD9\u9AD8\u6548\u8FD0\u8F6C\u4E2D\uFF01\u8F90\u5C04 5.5 \u683C\u9AD8\u5BC6\u5546\u5708\u4E0E\u4F4F\u533A\uFF0C\u5F7B\u5E95\u7F13\u89E3\u5730\u9762\u62E5\u5835\u3002\u300D";
      } else if (b.id === "metro_track" || b.id === "rail_track") {
        const eTxt = (b.elevation || 0) > 0 ? `+${b.elevation}m \u9AD8\u67B6\u6865` : (b.elevation || 0) < 0 ? `${b.elevation}m \u5730\u4E0B\u96A7\u9053` : "0m \u5730\u9762\u7EBF";
        quote = `\u300C${def.name}\uFF08${eTxt}${b.isBridge ? " \xB7 \u8DE8\u6CB3\u5927\u6865" : ""}\uFF09\uFF1A\u8054\u52A8\u8F66\u7AD9\u81EA\u52A8\u53D1\u8F66\uFF0C\u6784\u5EFA\u7ACB\u4F53\u8F68\u4EA4\u7F51\u7EDC\uFF01\u300D`;
      } else if (b.id === "highway") {
        quote = `\u300C\u57CE\u5E02\u9AD8\u901F\uFF08${b.isBridge ? "\u8DE8\u6CB3\u9AD8\u901F\u5927\u6865" : (b.elevation || 0) > 0 ? "\u9AD8\u67B6\u5FEB\u901F\u8DEF" : "\u5730\u9762\u5FEB\u901F\u8DEF"}\uFF09\uFF1A\u627F\u62C5 48\xD748 \u8DE8\u533A\u7269\u6D41\u4E0E\u901A\u52E4\u5E72\u7EBF\uFF01\u300D`;
      }
      if (tile.trackOverlay && def.isRoad) {
        const ovDef = FACILITY_MAP[tile.trackOverlay.id];
        const ovElev = tile.trackOverlay.elevation || 0;
        const roadElev = b.elevation || 0;
        if (ovElev === 0 && roadElev === 0) {
          quote = `\u300C\u{1F6A7} ${(ovDef == null ? void 0 : ovDef.name) || "\u94C1\u8DEF"}\u5E73\u4EA4\u9053\u53E3\uFF1A\u516C\u8DEF\u4E0E\u8F68\u4EA4\u540C\u5C42\u5B89\u5168\u4E92\u901A\uFF0C\u5217\u8F66\u901A\u8FC7\u65F6\u81EA\u52A8\u843D\u6746\u793A\u8B66\uFF0C\u4EA6\u53EF\u4E00\u952E\u5347\u4E3A\u9AD8\u67B6/\u96A7\u9053\uFF01\u300D`;
        } else if (ovElev > 0) {
          quote = `\u300C\u{1F309} ${(ovDef == null ? void 0 : ovDef.name) || "\u9AD8\u67B6\u8F7B\u8F68"} (+${ovElev}m) \u51CC\u7A7A\u8DE8\u8D8A\u672C\u8DEF\u6BB5\uFF0C\u5730\u9762\u8F66\u6D41\u4E0E\u8F68\u9053\u4EA4\u901A\u4E92\u4E0D\u5E72\u6270\uFF01\u300D`;
        } else if (ovElev < 0) {
          quote = `\u300C\u{1F687} ${(ovDef == null ? void 0 : ovDef.name) || "\u5730\u4E0B\u8F68\u4EA4"} (${ovElev}m) \u4E0B\u7A7F\u672C\u8DEF\u6BB5\u96A7\u9053\u901A\u884C\uFF0C\u91CA\u653E\u5B9D\u8D35\u5730\u9762\u7A7A\u95F4\uFF01\u300D`;
        } else {
          quote = `\u300C\u{1F309} \u9AD8\u67B6\u5FEB\u901F\u8DEF (+${roadElev}m) \u7ACB\u4F53\u4E0A\u8DE8 ${(ovDef == null ? void 0 : ovDef.name) || "\u5730\u9762\u94C1\u8DEF"}\uFF0C\u516C\u94C1\u53CC\u7EBF\u5168\u901F\u901A\u884C\uFF01\u300D`;
        }
      }
      let specialAction = null;
      if (b.id === "industrial" && !b.ecoFilter && !b.cleanTech) {
        specialAction = {
          kind: "ecoFilter",
          label: "\u{1F33F} \u73AF\u4FDD\u6EE4\u7F51 $120",
          canRun: this.cash >= 120,
          desc: "\u6C38\u4E45\u51CF\u6C61 40%"
        };
      } else if (["stadium", "plaza", "water_park", "sports_arena"].includes(b.id)) {
        specialAction = {
          kind: "festival",
          label: this.festivalCooldown > 0 ? `\u{1F386} \u51B7\u5374 ${this.festivalCooldown}\u65E5` : "\u{1F386} \u5E02\u6C11\u76DB\u4F1A $180",
          canRun: this.festivalCooldown <= 0 && this.cash >= 180,
          desc: "\u5168\u57CE\u5E78\u798F+8 \xB7 \u6587\u65C5+25% (3\u65E5)"
        };
      }
      return {
        tile,
        b,
        trackOverlay: tile.trackOverlay || null,
        def,
        style,
        archName,
        services,
        synergyBadges,
        quote,
        specialAction,
        upgradeInfo: this.getUpgradeInfo(x, y),
        knowledge: CITY_KNOWLEDGE[b.id] || null,
        waterfrontBonus: !!(def.waterfrontBonusGen && this.isAdjacentToWater(x, y))
      };
    }
    _checkUrbanDiscoveries() {
      var _a, _b, _c, _d;
      if (this._suppressDiscoveries) return;
      const unlock = (id) => {
        if (this.discoveries.includes(id)) return;
        const d = URBAN_DISCOVERIES.find((item) => item.id === id);
        if (!d) return;
        this.discoveries.push(id);
        this.cash += d.reward;
        this.totalEarned += d.reward;
        this.events.push({ type: "discovery", id: d.id, title: d.title, tip: d.tip, reward: d.reward, color: d.color });
      };
      const s = this.stats;
      if (this.grid.some((t) => t.building && (t.building.id === "residential" || t.building.id === "villa") && t.building.pollution >= 6)) {
        unlock("disc_nimby");
      }
      if ((((_a = s.synergyCounts) == null ? void 0 : _a.greenbelt) || 0) >= 1) unlock("disc_greenbelt");
      if ((((_b = s.synergyCounts) == null ? void 0 : _b.min15) || 0) >= 1) unlock("disc_15min");
      if ((((_c = s.synergyCounts) == null ? void 0 : _c.tod) || 0) >= 1) unlock("disc_tod");
      if (this.grid.some(
        (t) => t.building && (t.building.id === "water_pump" || t.building.id === "water_plant") && this.isAdjacentToWater(t.x, t.y)
      )) {
        unlock("disc_sponge");
      }
      if ((((_d = s.synergyCounts) == null ? void 0 : _d.innovation) || 0) >= 1) unlock("disc_innovation");
      if (s.cleanGridActive && (s.counts.wind_turbine || 0) + (s.counts.solar_plant || 0) + (s.counts.fusion_dome || 0) + (s.counts.substation || 0) >= 2) {
        unlock("disc_cleangrid");
      }
      if ((s.counts.tower || 0) + (s.counts.central_park || 0) + (s.counts.aquarium || 0) + (s.counts.grand_hotel || 0) >= 1) {
        unlock("disc_landmark");
      }
      if ((s.expandedSectors || 0) >= 1) {
        unlock("disc_expansion");
      }
      if ((s.counts.rail_hub || 0) + (s.counts.metro_station || 0) >= 1 && (s.railTiles || 0) + (s.metroTiles || 0) >= 4) {
        unlock("disc_rail_transit");
      }
    }
    // ============ 税收、法令、市政债、任务与市民请愿 ============
    setTaxRate(rate) {
      if (!TAX_LEVELS.some((t) => t.rate === rate)) return false;
      this.taxRate = rate;
      this.recompute();
      return true;
    }
    togglePolicy(policyId) {
      const pol = POLICIES.find((p) => p.id === policyId);
      if (!pol) return { ok: false, reason: "\u672A\u77E5\u6CD5\u4EE4" };
      if (pol.tier > this.mayorTier && !this.policies[policyId]) {
        return { ok: false, reason: `\u9700\u5E02\u957F Lv.${pol.tier} \u89E3\u9501` };
      }
      this.policies[policyId] = !this.policies[policyId];
      this.recompute();
      return { ok: true, active: !!this.policies[policyId] };
    }
    issueBond() {
      if (this.bonds.length >= 2) return { ok: false, reason: "\u6700\u591A\u540C\u65F6\u53D1\u884C 2 \u7B14\u5E02\u653F\u503A" };
      this.cash += 1500;
      this.bonds.push({ remainingDays: 20, dailyPayment: 90 });
      this.recompute();
      this.events.push({ type: "toast", text: "\u53D1\u884C\u5E02\u653F\u503A +$1,500", color: "#FBBF24", sub: "\u5206 20 \u65E5\u507F\u8FD8\uFF0C\u6BCF\u65E5 $90" });
      return { ok: true, amount: 1500 };
    }
    getQuestStates() {
      return MAYOR_QUESTS.map((q) => {
        const claimed = this.claimedQuests.includes(q.id);
        const completed = claimed || q.check(this.stats);
        return {
          ...q,
          claimed,
          completed,
          canClaim: completed && !claimed,
          progressText: claimed ? "\u5DF2\u9886\u5956" : q.progress(this.stats)
        };
      });
    }
    claimQuest(questId) {
      const q = MAYOR_QUESTS.find((item) => item.id === questId);
      if (!q) return { ok: false, reason: "\u672A\u77E5\u4EFB\u52A1" };
      if (this.claimedQuests.includes(questId)) return { ok: false, reason: "\u5956\u52B1\u5DF2\u9886\u53D6" };
      if (!q.check(this.stats)) return { ok: false, reason: "\u4EFB\u52A1\u6761\u4EF6\u5C1A\u672A\u8FBE\u6210" };
      this.claimedQuests.push(questId);
      this.cash += q.reward;
      this.totalEarned += q.reward;
      const [hx, hy] = this.stats.cityHallPos;
      this.events.push({ type: "questClaim", id: q.id, title: q.title, reward: q.reward, hallX: hx, hallY: hy });
      return { ok: true, reward: q.reward };
    }
    resolveEvent(choiceKey) {
      if (!this.pendingEvent) return { ok: false, reason: "\u5F53\u524D\u65E0\u5F85\u5904\u7406\u8BF7\u613F" };
      const ev = this.pendingEvent;
      const ch = choiceKey === "B" ? ev.choiceB : ev.choiceA;
      let covered = false;
      if (ev.requiresService === "fire") covered = (this.stats.counts.fire_station || 0) >= 1;
      if (ev.requiresService === "health") covered = (this.stats.counts.hospital || 0) >= 1;
      const cashDelta = covered && ch.cashIfCovered !== void 0 ? ch.cashIfCovered : ch.cash;
      const happyDelta = covered && ch.happyIfCovered !== void 0 ? ch.happyIfCovered : ch.happy;
      this.cash += cashDelta;
      if (cashDelta > 0) this.totalEarned += cashDelta;
      if (ch.buffDays > 0 || happyDelta !== 0) {
        this.activeBuffs.push({
          daysLeft: Math.max(4, ch.buffDays || 5),
          incomeMult: ch.incomeMult || 1,
          happyBonus: happyDelta
        });
      }
      this.pendingEvent = null;
      this.eventCooldown = 10 + Math.floor(this.rng() * 6);
      this.recompute();
      const summary = `${cashDelta >= 0 ? "+" : "-"}$${Math.abs(cashDelta)} \xB7 \u5E78\u798F ${happyDelta >= 0 ? "+" : ""}${happyDelta}`;
      this.events.push({
        type: "toast",
        text: ch.result,
        color: happyDelta >= 0 ? "#34D399" : "#FBBF24",
        sub: covered && ev.requiresService ? `\u5E02\u653F\u670D\u52A1\u5DF2\u8986\u76D6\uFF01${summary}` : summary
      });
      return { ok: true, cashDelta, happyDelta };
    }
    setSpeed(spd) {
      this.speed = clamp(Math.floor(spd), 0, 3);
    }
    cycleLighting() {
      const order = ["day", "dusk", "auto"];
      const idx = (order.indexOf(this.lightingMode) + 1) % order.length;
      this.lightingMode = order[idx];
      return this.lightingMode;
    }
    getNightFactor() {
      if (this.lightingMode === "day") return 0;
      if (this.lightingMode === "dusk") return 0.78;
      const phase = Math.sin(this.timeOfDay * Math.PI * 2 - Math.PI * 0.5);
      return clamp((-phase - 0.15) * 1.15, 0, 0.85);
    }
    // ============ 核心模拟重算（水电、路网、覆盖率、污染、地价、经济） ============
    recompute() {
      const n = GRID_SIZE * GRID_SIZE;
      const f = this.fields;
      f.fire.fill(0);
      f.police.fill(0);
      f.health.fill(0);
      f.edu.fill(0);
      f.park.fill(0);
      f.transit.fill(0);
      f.powerBoost.fill(0);
      f.pollution.fill(0);
      f.rawPollution.fill(0);
      f.scrub.fill(0);
      f.landValue.fill(55);
      f.happiness.fill(64);
      f.cleanTech.fill(0);
      const counts = {};
      for (const fac of FACILITIES) counts[fac.id] = 0;
      let cityHallPos = [...this.mapDef.cityHallPos];
      let cityHallLevel = 1;
      let powerSupply = 0;
      let cleanPowerGen = 0;
      let waterSupply = 0;
      let globalHappy = 0;
      let globalScrub = 0;
      let hasUniversity = false;
      let roadCount = 0;
      let highwayTiles = 0;
      let railTiles = 0;
      let metroTiles = 0;
      let bridgeTiles = 0;
      let powerFacilities = 0;
      let waterFacilities = 0;
      this._roadIndices = [];
      this._walkableRoadIndices = [];
      this._railIndices = [];
      this._metroIndices = [];
      this._parkIndices = [];
      const hasTrackOfType = (gx, gy, trackType) => {
        const nb = this.tileAt(gx, gy);
        if (!nb) return false;
        const b1 = nb.building;
        if (b1) {
          const d1 = FACILITY_MAP[b1.id];
          if ((d1 == null ? void 0 : d1.trackType) === trackType || (d1 == null ? void 0 : d1.isTransitStation)) return true;
        }
        const b2 = nb.trackOverlay;
        if (b2) {
          const d2 = FACILITY_MAP[b2.id];
          if ((d2 == null ? void 0 : d2.trackType) === trackType) return true;
        }
        return false;
      };
      for (const tile of this.grid) {
        const b = tile.building;
        if (b) {
          b.synergies = [];
          b.coveredBuildings = 0;
          b.coveredPop = 0;
          const def = FACILITY_MAP[b.id];
          counts[b.id] = (counts[b.id] || 0) + 1;
          if (b.isBridge || tile.terrain === "water") bridgeTiles += 1;
          if (b.id === "city_hall") {
            cityHallPos = [tile.x, tile.y];
            cityHallLevel = b.level;
            const chPow = def.powerGen + (b.level - 1) * 16;
            powerSupply += chPow;
            cleanPowerGen += chPow;
            waterSupply += def.waterGen + (b.level - 1) * 16;
          } else {
            if (def.powerGen) {
              powerSupply += def.powerGen;
              if (!def.pollution) cleanPowerGen += def.powerGen;
              powerFacilities += 1;
            }
            if (def.waterGen) {
              waterSupply += def.waterGen + (def.waterfrontBonusGen && this.isAdjacentToWater(tile.x, tile.y) ? def.waterfrontBonusGen : 0);
              waterFacilities += 1;
            }
          }
          if (def.isRoad) {
            roadCount += 1;
            if (def.isHighway) highwayTiles += 1;
            this._roadIndices.push(tile.idx);
            if (!def.isHighway) this._walkableRoadIndices.push(tile.idx);
            let mask = 0;
            for (const [dx, dy, bit] of DIRS) {
              const nb = this.tileAt(tile.x + dx, tile.y + dy);
              if (nb && nb.building && (FACILITY_MAP[nb.building.id].isRoad || nb.building.id === "city_hall")) {
                mask |= bit;
              }
            }
            b.roadMask = mask;
          }
          if (def.isTrack || def.isTransitStation) {
            const tType = def.trackType || def.isTransitStation;
            if (def.trackType === "rail") {
              railTiles += 1;
              this._railIndices.push(tile.idx);
            } else if (def.trackType === "metro") {
              metroTiles += 1;
              this._metroIndices.push(tile.idx);
            } else if (def.isTransitStation === "rail") {
              this._railIndices.push(tile.idx);
              if (DIRS.some(([dx, dy]) => hasTrackOfType(tile.x + dx, tile.y + dy, "metro"))) {
                this._metroIndices.push(tile.idx);
              }
            } else if (def.isTransitStation === "metro") {
              this._metroIndices.push(tile.idx);
              if (DIRS.some(([dx, dy]) => hasTrackOfType(tile.x + dx, tile.y + dy, "rail"))) {
                this._railIndices.push(tile.idx);
              }
            }
            let tMask = 0;
            for (const [dx, dy, bit] of DIRS) {
              if (hasTrackOfType(tile.x + dx, tile.y + dy, tType)) tMask |= bit;
            }
            b.trackMask = tMask;
          }
          if (def.serviceType === "park") this._parkIndices.push(tile.idx);
          if (def.globalHappy) globalHappy += def.globalHappy;
          if (def.globalScrub) globalScrub += def.globalScrub;
          if (def.isUniversity) hasUniversity = true;
        }
        if (tile.trackOverlay) {
          const ov = tile.trackOverlay;
          const oDef = FACILITY_MAP[ov.id];
          counts[ov.id] = (counts[ov.id] || 0) + 1;
          if (ov.isBridge || tile.terrain === "water") bridgeTiles += 1;
          if ((oDef == null ? void 0 : oDef.trackType) === "rail") {
            railTiles += 1;
            this._railIndices.push(tile.idx);
          } else if ((oDef == null ? void 0 : oDef.trackType) === "metro") {
            metroTiles += 1;
            this._metroIndices.push(tile.idx);
          }
          let tMask = 0;
          for (const [dx, dy, bit] of DIRS) {
            if (hasTrackOfType(tile.x + dx, tile.y + dy, oDef == null ? void 0 : oDef.trackType)) tMask |= bit;
          }
          ov.trackMask = tMask;
        }
      }
      const connectedRoads = new Uint8Array(n);
      const queue = [];
      const hallIdx = cityHallPos[1] * GRID_SIZE + cityHallPos[0];
      connectedRoads[hallIdx] = 1;
      queue.push(hallIdx);
      for (let head = 0; head < queue.length; head++) {
        const cur = queue[head];
        const cx = cur % GRID_SIZE;
        const cy = (cur - cx) / GRID_SIZE;
        for (const [dx, dy] of DIRS) {
          const nb = this.tileAt(cx + dx, cy + dy);
          if (!nb || connectedRoads[nb.idx] || !nb.building) continue;
          if (FACILITY_MAP[nb.building.id].isRoad) {
            connectedRoads[nb.idx] = 1;
            queue.push(nb.idx);
          }
        }
      }
      const consumers = [];
      let powerDemand = 0;
      let waterDemand = 0;
      let noRoadCount = 0;
      for (const tile of this.grid) {
        const b = tile.building;
        if (!b) continue;
        const def = FACILITY_MAP[b.id];
        if (def.needsRoad) {
          b.hasRoad = this.isAdjacentToRoad(tile.x, tile.y);
          let conn = false;
          for (const [dx, dy] of DIRS) {
            const nb = this.tileAt(tile.x + dx, tile.y + dy);
            if (nb && connectedRoads[nb.idx]) conn = true;
          }
          b.roadConnected = conn;
          if (!b.hasRoad) noRoadCount += 1;
        } else {
          b.hasRoad = true;
          b.roadConnected = true;
        }
        const lvMult = def.zone ? 1 + (b.level - 1) * 0.65 : 1;
        const pUse = Math.round((def.powerUse || 0) * lvMult);
        const wUse = Math.round((def.waterUse || 0) * lvMult);
        powerDemand += pUse;
        waterDemand += wUse;
        const distHall = Math.hypot(tile.x - cityHallPos[0], tile.y - cityHallPos[1]);
        consumers.push({ tile, b, pUse, wUse, distHall });
      }
      consumers.sort((a, b) => a.distHall - b.distHall);
      let remPower = powerSupply;
      let remWater = waterSupply;
      let unpoweredCount = 0;
      let unwateredCount = 0;
      for (const c of consumers) {
        if (c.pUse <= 0 || remPower >= c.pUse) {
          c.b.powered = true;
          remPower -= c.pUse;
        } else {
          c.b.powered = false;
          unpoweredCount += 1;
        }
        if (c.wUse <= 0 || remWater >= c.wUse) {
          c.b.watered = true;
          remWater -= c.wUse;
        } else {
          c.b.watered = false;
          unwateredCount += 1;
        }
      }
      for (const tile of this.grid) {
        const b = tile.building;
        if (!b) continue;
        const def = FACILITY_MAP[b.id];
        const active = b.powered && b.watered && b.hasRoad;
        if (!active && def.needsRoad) continue;
        if (def.radius && (def.serviceType || def.happyBonus || def.scrub || def.isUniversity || def.powerBoost)) {
          const rad = def.radius;
          const rCeil = Math.ceil(rad);
          const y0 = Math.max(0, tile.y - rCeil);
          const y1 = Math.min(MAX_GRID_SIZE - 1, tile.y + rCeil);
          const x0 = Math.max(0, tile.x - rCeil);
          const x1 = Math.min(MAX_GRID_SIZE - 1, tile.x + rCeil);
          for (let y = y0; y <= y1; y++) {
            for (let x = x0; x <= x1; x++) {
              const d = Math.hypot(x - tile.x, y - tile.y);
              if (d > rad) continue;
              const falloff = 1 - d / (rad + 0.6) * 0.5;
              const idx = y * MAX_GRID_SIZE + x;
              if (def.serviceType === "fire") f.fire[idx] = Math.min(1, f.fire[idx] + falloff);
              if (def.serviceType === "police") f.police[idx] = Math.min(1, f.police[idx] + falloff);
              if (def.serviceType === "health") f.health[idx] = Math.min(1, f.health[idx] + falloff);
              if (def.serviceType === "edu") f.edu[idx] = Math.min(1, f.edu[idx] + falloff);
              if (def.serviceType === "park") f.park[idx] = Math.min(1, f.park[idx] + falloff);
              if (def.serviceType === "transit") f.transit[idx] = Math.min(1, f.transit[idx] + falloff);
              if (def.powerBoost) f.powerBoost[idx] = Math.min(1, f.powerBoost[idx] + falloff);
              if (def.isUniversity) f.cleanTech[idx] = 1;
              if (def.happyBonus) f.happiness[idx] += def.happyBonus * falloff;
              if (def.scrub) {
                f.scrub[idx] += def.scrub * falloff;
                f.pollution[idx] -= def.scrub * falloff;
              }
            }
          }
        }
      }
      const greenPolMult = this.policies.green_subsidy ? 0.72 : 1;
      for (const tile of this.grid) {
        const b = tile.building;
        if (!b) continue;
        const def = FACILITY_MAP[b.id];
        if (!def.pollution || !def.radius) continue;
        const cleanTech = b.id === "industrial" && (f.cleanTech[tile.idx] === 1 || hasUniversity);
        b.cleanTech = cleanTech;
        const filterMult = b.ecoFilter ? 0.6 : 1;
        const polBase = def.pollution * (cleanTech ? 0.28 : 1) * filterMult * greenPolMult;
        const rad = def.radius;
        const rCeil = Math.ceil(rad);
        const y0 = Math.max(0, tile.y - rCeil);
        const y1 = Math.min(MAX_GRID_SIZE - 1, tile.y + rCeil);
        const x0 = Math.max(0, tile.x - rCeil);
        const x1 = Math.min(MAX_GRID_SIZE - 1, tile.x + rCeil);
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const d = Math.hypot(x - tile.x, y - tile.y);
            if (d > rad) continue;
            const idx = y * MAX_GRID_SIZE + x;
            const addPol = polBase * (1 - d / (rad + 0.5));
            f.rawPollution[idx] += addPol;
            f.pollution[idx] += addPol;
          }
        }
      }
      const cleanEnergyRatio = powerSupply > 0 ? clamp(cleanPowerGen / powerSupply, 0, 1) : 1;
      const cleanGridActive = powerFacilities >= 1 && cleanEnergyRatio >= 0.6;
      const cleanGridHappy = cleanGridActive ? 6 : 0;
      const taxObj = TAX_LEVELS.find((t) => t.rate === this.taxRate) || TAX_LEVELS[1];
      let policyHappy = 0;
      let policyUpkeep = 0;
      let comMult = 1;
      let indMult = 1;
      let tourMult = this.mapDef.tourismBonus;
      for (const p of POLICIES) {
        if (!this.policies[p.id]) continue;
        policyUpkeep += p.upkeep;
        if (p.happyBonus) policyHappy += p.happyBonus;
        if (p.commercialMult) comMult *= p.commercialMult;
        if (p.industrialMult) indMult *= p.industrialMult;
        if (p.tourismMult) tourMult *= p.tourismMult;
      }
      let buffHappy = 0;
      let buffIncomeMult = 1;
      for (const bf of this.activeBuffs) {
        buffHappy += bf.happyBonus || 0;
        buffIncomeMult *= bf.incomeMult || 1;
      }
      const synergyCounts = { min15: 0, tod: 0, greenbelt: 0, waterfront: 0, innovation: 0 };
      for (let i = 0; i < n; i++) {
        const tile = this.grid[i];
        const pol = Math.max(0, f.pollution[i] - globalScrub);
        f.pollution[i] = pol;
        const isWaterfront = this.isAdjacentToWater(tile.x, tile.y);
        const waterAdj = isWaterfront ? 8 : 0;
        const svcCount = (f.fire[i] > 0.18 ? 1 : 0) + (f.police[i] > 0.18 ? 1 : 0) + (f.health[i] > 0.18 ? 1 : 0) + (f.edu[i] > 0.18 ? 1 : 0) + (f.park[i] > 0.18 ? 1 : 0);
        const totalAmenityCount = svcCount + (f.transit[i] > 0.18 ? 1 : 0);
        let synHappy = 0;
        let synValue = 0;
        const b = tile.building;
        if (b) {
          const def = FACILITY_MAP[b.id];
          const isRes = b.id === "residential" || b.id === "villa";
          if (isRes && totalAmenityCount >= 3) {
            b.synergies.push("15min");
            synergyCounts.min15 += 1;
            synHappy += 10;
            synValue += 15;
          }
          const adjAvenue = DIRS.some(([dx, dy]) => {
            const nb = this.tileAt(tile.x + dx, tile.y + dy);
            return nb && nb.building && nb.building.id === "avenue";
          });
          if ((b.id === "commercial" || isRes) && (f.transit[i] > 0.18 || adjAvenue)) {
            b.synergies.push("tod");
            synergyCounts.tod += 1;
            synValue += 6;
          }
          if (def.scrub && f.rawPollution[i] > 1.5 || isRes && f.scrub[i] > 3 && f.rawPollution[i] > 2) {
            b.synergies.push("greenbelt");
            synergyCounts.greenbelt += 1;
            synHappy += 4;
          }
          if (isWaterfront && ["residential", "villa", "park", "plaza", "water_park", "water_pump", "water_plant", "aquarium", "grand_hotel"].includes(b.id)) {
            b.synergies.push("waterfront");
            synergyCounts.waterfront += 1;
            synValue += 12;
          }
          if (b.id === "industrial" && b.cleanTech) {
            b.synergies.push("innovation");
            synergyCounts.innovation += 1;
          }
        }
        let happy = f.happiness[i] + globalHappy + cleanGridHappy + policyHappy + buffHappy + taxObj.happyDelta + waterAdj + synHappy - pol * 1.15;
        if (b) {
          if (!b.powered) happy -= 22;
          if (!b.watered) happy -= 22;
          if (!b.hasRoad) happy -= 18;
        }
        f.happiness[i] = clamp(happy, 10, 100);
        f.landValue[i] = clamp(
          42 + waterAdj * 1.2 + svcCount * 10 + f.park[i] * 14 + f.transit[i] * 8 + synValue - pol * 0.9,
          10,
          100
        );
        if (b) {
          b.pollution = Math.round(pol);
          b.happiness = Math.round(f.happiness[i]);
          b.landValue = Math.round(f.landValue[i]);
        }
      }
      for (const tile of this.grid) {
        const b = tile.building;
        if (!b) continue;
        const def = FACILITY_MAP[b.id];
        if (!def.radius || !def.serviceType && !def.isUniversity && b.id !== "city_hall") continue;
        let covB = 0;
        let covP = 0;
        const rCeil = Math.ceil(def.radius);
        const y0 = Math.max(0, tile.y - rCeil);
        const y1 = Math.min(MAX_GRID_SIZE - 1, tile.y + rCeil);
        const x0 = Math.max(0, tile.x - rCeil);
        const x1 = Math.min(MAX_GRID_SIZE - 1, tile.x + rCeil);
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            if (x === tile.x && y === tile.y) continue;
            const other = this.tileAt(x, y);
            if (!other || !other.building) continue;
            const od = FACILITY_MAP[other.building.id];
            if (!od.zone) continue;
            if (Math.hypot(x - tile.x, y - tile.y) <= def.radius) {
              covB += 1;
              covP += Math.round(other.building.pop || other.building.jobs || 0);
            }
          }
        }
        b.coveredBuildings = covB;
        b.coveredPop = covP;
      }
      let zoneCount = 0;
      let disconnectedZones = 0;
      let transitCoveredZones = 0;
      let svcCoveredZones = 0;
      let eduCoveredZones = 0;
      let totalZonePollution = 0;
      for (const tile of this.grid) {
        const b = tile.building;
        if (!b) continue;
        const def = FACILITY_MAP[b.id];
        if (def.zone) {
          zoneCount += 1;
          if (!b.roadConnected) disconnectedZones += 1;
          if (f.transit[tile.idx] > 0.18) transitCoveredZones += 1;
          if (f.fire[tile.idx] > 0.18 || f.police[tile.idx] > 0.18 || f.health[tile.idx] > 0.18 || f.park[tile.idx] > 0.18) {
            svcCoveredZones += 1;
          }
          if (f.edu[tile.idx] > 0.18 || hasUniversity) eduCoveredZones += 1;
          totalZonePollution += b.pollution || 0;
        }
      }
      const avenueRatio = roadCount > 0 ? ((counts.avenue || 0) + highwayTiles * 1.4) / roadCount : 0;
      const transitRatio = zoneCount > 0 ? transitCoveredZones / zoneCount : 0;
      const railMetroBonus = Math.min(12, (counts.rail_hub || 0) * 4 + (counts.metro_station || 0) * 3 + Math.floor((railTiles + metroTiles) / 6));
      const congestionPenalty = zoneCount > roadCount * 2.2 ? (zoneCount - roadCount * 2.2) * 3.5 : 0;
      const trafficScore = clamp(
        Math.round(84 + avenueRatio * 12 + transitRatio * 14 + railMetroBonus - noRoadCount * 14 - disconnectedZones * 5 - congestionPenalty),
        25,
        100
      );
      const trafficTaxMult = 0.94 + trafficScore / 100 * 0.14;
      let totalPop = 0;
      let totalJobs = 0;
      let happySum = 0;
      let happyWeight = 0;
      let lv2PlusZones = 0;
      let resRev = 0;
      let comRev = 0;
      let indRev = 0;
      let tourismRev = 0;
      let facilityUpkeep = 0;
      let buildingScore = 0;
      for (const tile of this.grid) {
        if (tile.trackOverlay) {
          const oDef = FACILITY_MAP[tile.trackOverlay.id];
          facilityUpkeep += (oDef == null ? void 0 : oDef.upkeep) || 0;
        }
        const b = tile.building;
        if (!b) continue;
        const def = FACILITY_MAP[b.id];
        if (!def.isRoad && !def.isTrack && b.id !== "city_hall") {
          buildingScore += b.level || 1;
        }
        facilityUpkeep += def.upkeep || 0;
        if (def.tourism && b.powered && b.watered && b.hasRoad) {
          const wfTour = (b.synergies || []).includes("waterfront") ? 1.18 : 1;
          tourismRev += def.tourism * tourMult * wfTour;
        }
        if (def.zone) {
          if (b.level >= 2) lv2PlusZones += 1;
          const operational = b.powered && b.watered && b.hasRoad;
          const connBonus = b.roadConnected ? 1.08 : 0.94;
          const happyMult = 0.65 + b.happiness / 100 * 0.55;
          const lvIdx = clamp(b.level - 1, 0, 2);
          if (def.zone === "R") {
            totalPop += b.pop;
            happySum += b.happiness * Math.max(8, b.pop);
            happyWeight += Math.max(8, b.pop);
            if (operational) {
              const occ = clamp(b.pop / def.popCap[lvIdx], 0.25, 1);
              const min15Bonus = (b.synergies || []).includes("15min") ? 1.12 : 1;
              resRev += def.taxBase[lvIdx] * occ * taxObj.mult * happyMult * connBonus * min15Bonus;
            }
          } else if (def.zone === "C") {
            totalJobs += b.jobs;
            if (operational) {
              const gridBoost = f.powerBoost[tile.idx] > 0.15 ? 1.1 : 1;
              const transitBonus = 1 + f.transit[tile.idx] * 0.22 + f.edu[tile.idx] * 0.14;
              comRev += def.taxBase[lvIdx] * taxObj.mult * comMult * transitBonus * gridBoost * happyMult * connBonus * trafficTaxMult;
            }
          } else if (def.zone === "I") {
            totalJobs += b.jobs;
            if (operational) {
              const gridBoost = f.powerBoost[tile.idx] > 0.15 ? 1.1 : 1;
              const techBonus = b.cleanTech ? 1.28 : 1;
              indRev += def.taxBase[lvIdx] * taxObj.mult * indMult * techBonus * gridBoost * connBonus * trafficTaxMult;
            }
          }
        }
      }
      const avgHappiness = happyWeight > 0 ? clamp(happySum / happyWeight, 15, 100) : clamp(72 + globalHappy + cleanGridHappy + policyHappy + taxObj.happyDelta, 20, 100);
      const hallGrant = 65 + (cityHallLevel - 1) * 45 + (this.mayorTier - 1) * 20;
      const bondUpkeep = this.bonds.reduce((acc, b) => acc + b.dailyPayment, 0);
      resRev *= buffIncomeMult;
      comRev *= buffIncomeMult;
      indRev *= buffIncomeMult;
      tourismRev *= buffIncomeMult;
      const revenue = Math.round(resRev + comRev + indRev + tourismRev + hallGrant);
      const upkeep = Math.round(facilityUpkeep + policyUpkeep + bondUpkeep);
      const netIncome = revenue - upkeep;
      const avgPollution = zoneCount > 0 ? totalZonePollution / zoneCount : 0;
      const greenFacilities = (counts.park || 0) + (counts.plaza || 0) * 1.2 + (counts.water_park || 0) * 1.1 + (counts.water_plant || 0) * 0.9 + (counts.central_park || 0) * 3 + (counts.avenue || 0) * 0.35;
      const ecoScore = clamp(
        Math.round(
          38 + cleanEnergyRatio * 34 + Math.min(24, greenFacilities * 5) + (this.policies.green_subsidy ? 8 : 0) + (cleanGridActive ? 8 : 0) - avgPollution * 2.1
        ),
        15,
        100
      );
      const serviceCoveragePct = zoneCount > 0 ? Math.round(svcCoveredZones / zoneCount * 100) : 65;
      const eduCoveragePct = zoneCount > 0 ? Math.round(eduCoveredZones / zoneCount * 100) : 30;
      const cityDimensions = {
        livability: clamp(Math.round(avgHappiness * 0.72 + serviceCoveragePct * 0.28), 15, 100),
        economy: clamp(
          Math.round(46 + (netIncome >= 0 ? Math.min(34, netIncome / 10) : Math.max(-26, netIncome / 8)) + Math.min(20, totalJobs / 14)),
          15,
          100
        ),
        ecology: ecoScore,
        traffic: trafficScore,
        innovation: clamp(
          Math.round(28 + eduCoveragePct * 0.36 + (hasUniversity ? 22 : 0) + Math.min(18, this.unlockedKnowledge.length / 22 * 18)),
          15,
          100
        )
      };
      const cityScoreAvg = Math.round(
        (cityDimensions.livability + cityDimensions.economy + cityDimensions.ecology + cityDimensions.traffic + cityDimensions.innovation) / 5
      );
      const gradeObj = CITY_GRADES.find((g) => cityScoreAvg >= g.min) || CITY_GRADES[CITY_GRADES.length - 1];
      const popForDemand = Math.max(12, totalPop);
      const jobRatio = totalJobs / popForDemand;
      const rDemand = clamp(
        Math.round(52 + (jobRatio - 0.72) * 58 + (avgHappiness - 65) * 0.8 + taxObj.demandBonus - (unpoweredCount + unwateredCount) * 8),
        -60,
        100
      );
      const cDemand = clamp(
        Math.round(45 + (totalPop * 0.55 - (counts.commercial || 0) * 24) * 0.85 + taxObj.demandBonus * 0.6),
        -60,
        100
      );
      const iDemand = clamp(
        Math.round(50 + (totalPop * 0.48 - (counts.industrial || 0) * 26) * 0.9 + taxObj.demandBonus * 0.5),
        -60,
        100
      );
      let unlockedTiles = 0;
      let buildableTiles = 0;
      let usedBuildableTiles = 0;
      for (const t of this.grid) {
        if (!t.unlocked) continue;
        unlockedTiles += 1;
        if (t.terrain !== "water") {
          buildableTiles += 1;
          if (t.building) usedBuildableTiles += 1;
        }
      }
      const unlockedBounds = this.getUnlockedBounds();
      const transitRidership = Math.round(
        totalPop * clamp(
          (counts.bus_stop || 0) * 0.08 + (counts.metro_station || 0) * (0.14 + Math.min(0.18, metroTiles * 0.015)) + (counts.rail_hub || 0) * (0.2 + Math.min(0.24, railTiles * 0.015)),
          0,
          0.95
        ) + (counts.rail_hub || 0) * 45 + (counts.metro_station || 0) * 24
      );
      this.stats = {
        population: Math.round(totalPop),
        jobs: Math.round(totalJobs),
        happiness: Math.round(avgHappiness),
        powerSupply: Math.round(powerSupply),
        powerDemand: Math.round(powerDemand),
        waterSupply: Math.round(waterSupply),
        waterDemand: Math.round(waterDemand),
        revenue,
        upkeep,
        netIncome,
        revenueBreakdown: {
          res: Math.round(resRev),
          com: Math.round(comRev),
          ind: Math.round(indRev),
          tourism: Math.round(tourismRev),
          grant: Math.round(hallGrant)
        },
        upkeepBreakdown: {
          facilities: Math.round(facilityUpkeep),
          policies: Math.round(policyUpkeep),
          bonds: Math.round(bondUpkeep)
        },
        demand: { R: rDemand, C: cDemand, I: iDemand },
        counts,
        roadCount,
        highwayTiles,
        railTiles,
        metroTiles,
        bridgeTiles,
        transitRidership,
        powerFacilities,
        waterFacilities,
        lv2PlusZones,
        cityHallPos,
        unpoweredCount,
        unwateredCount,
        noRoadCount,
        buildingScore,
        trafficScore,
        cleanEnergyRatio: Number(cleanEnergyRatio.toFixed(2)),
        cleanGridActive,
        ecoScore,
        avgPollution: Number(avgPollution.toFixed(1)),
        serviceCoveragePct,
        eduCoveragePct,
        cityDimensions,
        cityScoreAvg,
        cityGrade: gradeObj.grade,
        cityGradeTitle: gradeObj.title,
        cityGradeColor: gradeObj.color,
        synergyCounts,
        deficitWarning: this.cash < 0,
        bailoutNeeded: this.cash <= -300 || this.deficitDays >= 3,
        unlockedSectors: this.unlockedSectors.size,
        expandedSectors: Math.max(0, this.unlockedSectors.size - CORE_SECTOR_IDS.length),
        totalSectors: SECTORS_PER_SIDE * SECTORS_PER_SIDE,
        unlockedTiles,
        buildableTiles,
        usedBuildableTiles,
        minUnlockedX: unlockedBounds.minX,
        minUnlockedY: unlockedBounds.minY,
        maxUnlockedX: unlockedBounds.maxX,
        maxUnlockedY: unlockedBounds.maxY
      };
    }
    // ============ 每日结算、分区自然升级、晋升与动态实体 ============
    step(dt) {
      const safeDt = Math.min(0.1, Math.max(0, dt));
      if (this.speed > 0) {
        const scaled = safeDt * this.speed;
        this.timeOfDay = (this.timeOfDay + scaled * 0.012) % 1;
        this.dayProgress += scaled / DAY_DURATION;
        while (this.dayProgress >= 1) {
          this.dayProgress -= 1;
          this._advanceDay();
        }
        this._stepEntities(scaled);
      }
    }
    _advanceDay() {
      this.day += 1;
      const growthMult = this.policies.universal_care ? 1.35 : 1;
      for (const tile of this.grid) {
        const b = tile.building;
        if (!b) continue;
        const def = FACILITY_MAP[b.id];
        if (!def.zone) continue;
        const lvIdx = clamp(b.level - 1, 0, 2);
        const operational = b.powered && b.watered && b.hasRoad;
        if (def.zone === "R") {
          const targetCap = def.popCap[lvIdx];
          if (operational) {
            const fillRate = b.happiness >= 60 ? 0.34 : 0.16;
            b.pop = Math.min(targetCap, b.pop + Math.max(3, (targetCap - b.pop) * fillRate));
          } else {
            b.pop = Math.max(4, b.pop - 3);
          }
        } else {
          const targetJobs = def.jobsCap[lvIdx];
          if (operational) {
            b.jobs = Math.min(targetJobs, b.jobs + Math.max(4, (targetJobs - b.jobs) * 0.38));
          } else {
            b.jobs = Math.max(4, b.jobs - 3);
          }
        }
        if (operational && b.level < 3) {
          const idx = tile.idx;
          const svcCount = (this.fields.fire[idx] > 0.18 ? 1 : 0) + (this.fields.police[idx] > 0.18 ? 1 : 0) + (this.fields.health[idx] > 0.18 ? 1 : 0) + (this.fields.edu[idx] > 0.18 ? 1 : 0) + (this.fields.park[idx] > 0.18 ? 1 : 0) + (this.fields.transit[idx] > 0.18 ? 1 : 0);
          const canLv2 = b.level === 1 && b.happiness >= 58;
          const canLv3 = b.level === 2 && b.happiness >= 74 && (svcCount >= 2 || b.landValue >= 68);
          if (canLv2 || canLv3) {
            const min15Mult = (b.synergies || []).includes("15min") ? 1.4 : 1;
            const gain = (20 + Math.max(0, b.happiness - 58) * 0.7 + svcCount * 6) * growthMult * min15Mult;
            b.growth = Math.min(100, b.growth + gain);
            if (b.growth >= 100) {
              b.level += 1;
              b.growth = 0;
              this.events.push({ type: "upgrade", x: tile.x, y: tile.y, idx: tile.idx, level: b.level, auto: true });
            }
          }
        }
      }
      if (this.festivalCooldown > 0) this.festivalCooldown -= 1;
      for (let i = this.bonds.length - 1; i >= 0; i--) {
        this.bonds[i].remainingDays -= 1;
        if (this.bonds[i].remainingDays <= 0) this.bonds.splice(i, 1);
      }
      for (let i = this.activeBuffs.length - 1; i >= 0; i--) {
        this.activeBuffs[i].daysLeft -= 1;
        if (this.activeBuffs[i].daysLeft <= 0) this.activeBuffs.splice(i, 1);
      }
      this.recompute();
      const net = this.stats.netIncome;
      this.cash = Math.max(-500, this.cash + net);
      if (this.stats.revenue > 0) this.totalEarned += this.stats.revenue;
      if (this.cash < 0) {
        this.deficitDays += 1;
        if (this.deficitDays === 1) {
          this.events.push({
            type: "toast",
            text: "\u26A0 \u8D22\u653F\u8D64\u5B57\u9884\u8B66\uFF01",
            color: "#F87171",
            sub: "\u70B9\u51FB\u53F3\u4E0A\u8D44\u91D1\u680F\u8C03\u7A0E\u3001\u53D1\u503A\u6216\u542F\u7528\u5E02\u8BAE\u4F1A\u7EBE\u56F0"
          });
        }
      } else {
        this.deficitDays = 0;
      }
      this.stats.deficitWarning = this.cash < 0;
      this.stats.bailoutNeeded = this.cash <= -300 || this.deficitDays >= 3;
      const [hx, hy] = this.stats.cityHallPos;
      this.events.push({ type: "dayTick", day: this.day, net, pop: this.stats.population, hallX: hx, hallY: hy });
      this._checkUrbanDiscoveries();
      this._checkTierUps();
      this._syncAmbientEntities();
      if (!this.pendingEvent && this.stats.population >= 45) {
        this.eventCooldown -= 1;
        if (this.eventCooldown <= 0) {
          const pick = CITY_EVENTS[Math.floor(this.rng() * CITY_EVENTS.length)];
          this.pendingEvent = pick;
          this.events.push({ type: "eventNotice", id: pick.id, title: pick.title });
        }
      }
    }
    _checkTierUps() {
      while (this.mayorTier < MAYOR_TIERS.length) {
        const next = MAYOR_TIERS[this.mayorTier];
        if (!next) break;
        const popOk = this.stats.population >= next.popReq;
        const happyOk = this.stats.happiness >= next.happyReq;
        const reqOk = !next.facilityReq || next.facilityReq.every((id) => (this.stats.counts[id] || 0) >= 1);
        const anyOk = !next.anyFacilityReq || next.anyFacilityReq.some((id) => (this.stats.counts[id] || 0) >= 1);
        if (popOk && happyOk && reqOk && anyOk) {
          this.mayorTier = next.tier;
          this.cash += next.grant;
          this.totalEarned += next.grant;
          const [hx, hy] = this.stats.cityHallPos;
          this.events.push({
            type: "tierUp",
            tier: next.tier,
            title: next.title,
            grant: next.grant,
            hallX: hx,
            hallY: hy
          });
        } else {
          break;
        }
      }
    }
    // ============ 道路车流、城际列车、高架轻轨列车与街景行人动画 ============
    _getRoadLaneOffset(tile) {
      var _a;
      const id = (_a = tile == null ? void 0 : tile.building) == null ? void 0 : _a.id;
      if (id === "highway") return 0.175;
      if (id === "avenue") return 0.145;
      return 0.115;
    }
    _getRoadSpeedMult(tile) {
      var _a;
      const id = (_a = tile == null ? void 0 : tile.building) == null ? void 0 : _a.id;
      if (id === "highway") return 1.55;
      if (id === "avenue") return 1.18;
      return 1;
    }
    _getSidewalkOffset(tile, jitter = 0) {
      var _a;
      const id = (_a = tile == null ? void 0 : tile.building) == null ? void 0 : _a.id;
      const base = id === "avenue" ? 0.365 : 0.34;
      return base + jitter;
    }
    _pickVehicleSpec(forHighway = false) {
      const r = this.rng();
      const hasBusStop = (this.stats.counts.bus_stop || 0) > 0;
      const busChance = forHighway ? 0.08 : hasBusStop ? 0.16 : this.stats.population >= 100 ? 0.07 : 0.03;
      const taxiChance = forHighway ? 0.08 : 0.15;
      const truckChance = forHighway ? 0.22 : 0.14;
      const suvChance = 0.23;
      if (r < busChance) {
        const liv = BUS_LIVERIES[Math.floor(this.rng() * BUS_LIVERIES.length)];
        return {
          kind: "bus",
          isBus: true,
          color: liv.body,
          secondaryColor: liv.stripe,
          roofColor: liv.roof,
          speed: 0.64 + this.rng() * 0.22
        };
      }
      if (r < busChance + taxiChance) {
        return {
          kind: "taxi",
          isBus: false,
          color: "#FACC15",
          secondaryColor: "#1E293B",
          roofColor: "#FEF08A",
          speed: 0.94 + this.rng() * 0.38
        };
      }
      if (r < busChance + taxiChance + truckChance) {
        const cabColor = this.rng() < 0.55 ? "#F8FAFC" : CAR_COLORS[Math.floor(this.rng() * CAR_COLORS.length)];
        return {
          kind: "truck",
          isBus: false,
          color: cabColor,
          secondaryColor: TRUCK_CARGO_COLORS[Math.floor(this.rng() * TRUCK_CARGO_COLORS.length)],
          roofColor: "#E2E8F0",
          speed: 0.68 + this.rng() * 0.25
        };
      }
      if (r < busChance + taxiChance + truckChance + suvChance) {
        const col2 = SUV_COLORS[Math.floor(this.rng() * SUV_COLORS.length)];
        return {
          kind: "suv",
          isBus: false,
          color: col2,
          secondaryColor: "#CBD5E1",
          roofColor: col2,
          speed: 0.84 + this.rng() * 0.36
        };
      }
      const col = CAR_COLORS[Math.floor(this.rng() * CAR_COLORS.length)];
      return {
        kind: "sedan",
        isBus: false,
        color: col,
        secondaryColor: "#E2E8F0",
        roofColor: col,
        speed: 0.9 + this.rng() * 0.42
      };
    }
    _makeWalkerAppearance() {
      const accRoll = this.rng();
      const accessory = accRoll < 0.14 ? "bag" : accRoll < 0.26 ? "backpack" : accRoll < 0.32 ? "umbrella" : null;
      return {
        color: WALKER_SHIRTS[Math.floor(this.rng() * WALKER_SHIRTS.length)],
        pantsColor: WALKER_PANTS[Math.floor(this.rng() * WALKER_PANTS.length)],
        skinTone: WALKER_SKINS[Math.floor(this.rng() * WALKER_SKINS.length)],
        hairColor: WALKER_HAIRS[Math.floor(this.rng() * WALKER_HAIRS.length)],
        accessory,
        umbrellaColor: WALKER_SHIRTS[Math.floor(this.rng() * WALKER_SHIRTS.length)],
        heightScale: 0.92 + this.rng() * 0.16
      };
    }
    _isWalkableRoad(gx, gy) {
      const t = this.tileAt(gx, gy);
      if (!t || !t.building) return false;
      const def = FACILITY_MAP[t.building.id];
      return !!(def && def.isRoad && !def.isHighway);
    }
    _pickNextWalkableRoad(gx, gy, prevX, prevY) {
      const opts = [];
      for (const [dx, dy] of DIRS) {
        if (this._isWalkableRoad(gx + dx, gy + dy)) {
          opts.push([gx + dx, gy + dy]);
        }
      }
      if (!opts.length) return null;
      const forward = opts.filter(([nx, ny]) => nx !== prevX || ny !== prevY);
      const pool = forward.length ? forward : opts;
      return pool[Math.floor(this.rng() * pool.length)];
    }
    _syncAmbientEntities() {
      var _a;
      const roadLen = this._roadIndices.length;
      const wantCars = roadLen >= 2 ? Math.min(120, Math.max(4, Math.floor(roadLen * 0.72 + this.stats.population / 220))) : 0;
      while (this.cars.length > wantCars) this.cars.pop();
      let carAttempts = 0;
      const maxCarAttempts = Math.max(24, (wantCars - this.cars.length) * 4);
      while (this.cars.length < wantCars && roadLen >= 2 && carAttempts < maxCarAttempts) {
        carAttempts += 1;
        const pickPos = (this.cars.length * 7 + Math.floor(this.rng() * roadLen)) % roadLen;
        const idx = this._roadIndices[pickPos];
        const gx = idx % GRID_SIZE;
        const gy = (idx - gx) / GRID_SIZE;
        const next = this._pickNextRoad(gx, gy, -1, -1);
        if (!next) continue;
        const dx = next[0] - gx;
        const dy = next[1] - gy;
        const tile = this.tileAt(gx, gy);
        const laneDist = this._getRoadLaneOffset(tile);
        const laneOffX = -dy * laneDist;
        const laneOffY = dx * laneDist;
        const t = this.rng();
        const x = gx + dx * t;
        const y = gy + dy * t;
        const spec = this._pickVehicleSpec(false);
        this.cars.push({
          fromX: gx,
          fromY: gy,
          toX: next[0],
          toY: next[1],
          x,
          y,
          nx: next[0],
          ny: next[1],
          dx,
          dy,
          visDx: dx,
          visDy: dy,
          laneOffX,
          laneOffY,
          renderX: x + laneOffX,
          renderY: y + laneOffY,
          t,
          ...spec
        });
      }
      const pruneTrains = (list, trackType) => {
        for (let i = list.length - 1; i >= 0; i--) {
          const tr = list[i];
          if (!this._tileHasTrack(tr.fromX, tr.fromY, trackType) || !this._tileHasTrack(tr.toX, tr.toY, trackType)) {
            list.splice(i, 1);
          }
        }
      };
      const getConnectedTracks = (indices, trackType) => {
        const seen = /* @__PURE__ */ new Set();
        const out = [];
        for (const idx of indices) {
          if (seen.has(idx)) continue;
          seen.add(idx);
          const gx = idx % GRID_SIZE;
          const gy = (idx - gx) / GRID_SIZE;
          if (this._pickNextTrack(gx, gy, -1, -1, trackType)) out.push(idx);
        }
        return out;
      };
      const makeTrainEntity = (gx, gy, next, trackType, isSubwayLivery) => {
        const back = this._pickNextTrack(gx, gy, next[0], next[1], trackType);
        const prevX = back && (back[0] !== next[0] || back[1] !== next[1]) ? back[0] : gx;
        const prevY = back && (back[0] !== next[0] || back[1] !== next[1]) ? back[1] : gy;
        const fwd = this._pickNextTrack(next[0], next[1], gx, gy, trackType);
        const nextX = fwd ? fwd[0] : gx;
        const nextY = fwd ? fwd[1] : gy;
        const t = 0.25 + this.rng() * 0.5;
        return {
          prevX,
          prevY,
          fromX: gx,
          fromY: gy,
          toX: next[0],
          toY: next[1],
          nextX,
          nextY,
          x: gx + (next[0] - gx) * t,
          y: gy + (next[1] - gy) * t,
          t,
          dwell: 0,
          speed: isSubwayLivery ? 1.85 + this.rng() * 0.35 : 1.7 + this.rng() * 0.35,
          color: isSubwayLivery ? "#F1F5F9" : "#F8FAFC",
          stripe: isSubwayLivery ? "#06B6D4" : "#2563EB",
          accent: isSubwayLivery ? "#0EA5E9" : "#EF4444",
          livery: isSubwayLivery ? "subway" : "express",
          trackType
        };
      };
      pruneTrains(this.trains, "rail");
      const connRail = getConnectedTracks(this._railIndices, "rail");
      const wantTrains = connRail.length >= 2 ? Math.min(10, Math.max(1, Math.ceil(connRail.length / 6))) : 0;
      while (this.trains.length > wantTrains) this.trains.pop();
      const hasMetroStationOnRail = (((_a = this.stats.counts) == null ? void 0 : _a.metro_station) || 0) > 0;
      let railSpawnIdx = 0;
      while (this.trains.length < wantTrains && connRail.length >= 2 && railSpawnIdx < connRail.length * 2) {
        const idx = connRail[(this.trains.length * 5 + railSpawnIdx) % connRail.length];
        railSpawnIdx += 1;
        const gx = idx % GRID_SIZE;
        const gy = (idx - gx) / GRID_SIZE;
        const next = this._pickNextTrack(gx, gy, -1, -1, "rail");
        if (!next) continue;
        const useSubway = hasMetroStationOnRail ? this.trains.length % 2 === 0 : this.trains.length === 0 || this.trains.length % 2 === 1;
        this.trains.push(makeTrainEntity(gx, gy, next, "rail", useSubway));
      }
      pruneTrains(this.metros, "metro");
      const connMetro = getConnectedTracks(this._metroIndices, "metro");
      const wantMetros = connMetro.length >= 2 ? Math.min(12, Math.max(1, Math.ceil(connMetro.length / 5))) : 0;
      while (this.metros.length > wantMetros) this.metros.pop();
      let metroSpawnIdx = 0;
      while (this.metros.length < wantMetros && connMetro.length >= 2 && metroSpawnIdx < connMetro.length * 2) {
        const idx = connMetro[(this.metros.length * 5 + metroSpawnIdx) % connMetro.length];
        metroSpawnIdx += 1;
        const gx = idx % GRID_SIZE;
        const gy = (idx - gx) / GRID_SIZE;
        const next = this._pickNextTrack(gx, gy, -1, -1, "metro");
        if (!next) continue;
        this.metros.push(makeTrainEntity(gx, gy, next, "metro", true));
      }
      const wantHwCars = 18;
      while (this.highwayCars.length < wantHwCars) {
        const dir = this.highwayCars.length % 2 === 0 ? 1 : -1;
        const spec = this._pickVehicleSpec(true);
        this.highwayCars.push({
          lane: dir > 0 ? 1 : -1,
          pos: -2 + this.rng() * (MAX_GRID_SIZE + 4),
          dir,
          dx: 0,
          dy: dir,
          ...spec,
          speed: (spec.kind === "truck" || spec.kind === "bus" ? 1.9 : 2.35) + this.rng() * 0.95
        });
      }
      const walkRoadLen = this._walkableRoadIndices.length;
      const parkLen = this._parkIndices.length;
      const wantWalkers = walkRoadLen >= 2 ? Math.min(110, Math.max(8, Math.floor(walkRoadLen * 0.65 + parkLen * 2 + this.stats.population / 95))) : parkLen > 0 ? Math.min(24, parkLen * 3) : 0;
      while (this.walkers.length > wantWalkers) this.walkers.pop();
      let wkAttempts = 0;
      const maxWkAttempts = Math.max(24, (wantWalkers - this.walkers.length) * 4);
      while (this.walkers.length < wantWalkers && wkAttempts < maxWkAttempts) {
        wkAttempts += 1;
        const preferRoad = walkRoadLen >= 2 && (parkLen === 0 || this.rng() < 0.82);
        if (preferRoad) {
          const pickPos = (this.walkers.length * 5 + Math.floor(this.rng() * walkRoadLen)) % walkRoadLen;
          const idx = this._walkableRoadIndices[pickPos];
          const gx = idx % GRID_SIZE;
          const gy = (idx - gx) / GRID_SIZE;
          const next = this._pickNextWalkableRoad(gx, gy, -1, -1);
          if (!next) continue;
          const dx = next[0] - gx;
          const dy = next[1] - gy;
          const side = this.rng() < 0.5 ? 1 : -1;
          const jitter = (this.rng() - 0.5) * 0.05;
          const sideDist = this._getSidewalkOffset(this.tileAt(gx, gy), jitter);
          const sideOffX = side * -dy * sideDist;
          const sideOffY = side * dx * sideDist;
          const t = this.rng();
          const cx = gx + dx * t;
          const cy = gy + dy * t;
          this.walkers.push({
            mode: "road",
            fromX: gx,
            fromY: gy,
            toX: next[0],
            toY: next[1],
            dx,
            dy,
            t,
            side,
            jitter,
            sideOffX,
            sideOffY,
            x: cx + sideOffX,
            y: cy + sideOffY,
            stride: this.rng() * Math.PI * 2,
            speed: 0.26 + this.rng() * 0.16,
            ...this._makeWalkerAppearance()
          });
        } else if (parkLen > 0) {
          const idx = this._parkIndices[Math.floor(this.rng() * parkLen)];
          const gx = idx % GRID_SIZE;
          const gy = (idx - gx) / GRID_SIZE;
          const phase = this.rng() * Math.PI * 2;
          this.walkers.push({
            mode: "park",
            ax: gx,
            ay: gy,
            x: gx + Math.cos(phase) * 0.26,
            y: gy + Math.sin(phase * 1.3) * 0.22,
            dx: -Math.sin(phase),
            dy: Math.cos(phase * 1.3),
            phase,
            stride: this.rng() * Math.PI * 2,
            speed: 1.05 + this.rng() * 0.65,
            ...this._makeWalkerAppearance()
          });
        } else {
          break;
        }
      }
    }
    _tileHasTrack(gx, gy, trackType) {
      const nb = this.tileAt(gx, gy);
      if (!nb) return false;
      if (nb.building) {
        const d = FACILITY_MAP[nb.building.id];
        if ((d == null ? void 0 : d.trackType) === trackType || (d == null ? void 0 : d.isTransitStation)) return true;
      }
      if (nb.trackOverlay) {
        const d = FACILITY_MAP[nb.trackOverlay.id];
        if ((d == null ? void 0 : d.trackType) === trackType) return true;
      }
      return false;
    }
    _getTrackElevation(gx, gy, trackType) {
      var _a, _b, _c;
      const t = this.tileAt(gx, gy);
      if (!t) return 0;
      if (t.trackOverlay && ((_a = FACILITY_MAP[t.trackOverlay.id]) == null ? void 0 : _a.trackType) === trackType) {
        return Number.isFinite(t.trackOverlay.elevation) ? t.trackOverlay.elevation : 0;
      }
      if (t.building) {
        const d = FACILITY_MAP[t.building.id];
        if ((d == null ? void 0 : d.trackType) === trackType) {
          return t.building.elevation || 0;
        }
        if (d == null ? void 0 : d.isTransitStation) {
          for (const [dx, dy] of DIRS) {
            const nb = this.tileAt(gx + dx, gy + dy);
            if (!nb) continue;
            if (nb.trackOverlay && ((_b = FACILITY_MAP[nb.trackOverlay.id]) == null ? void 0 : _b.trackType) === trackType) {
              return Number.isFinite(nb.trackOverlay.elevation) ? nb.trackOverlay.elevation : 0;
            }
            if (nb.building && ((_c = FACILITY_MAP[nb.building.id]) == null ? void 0 : _c.trackType) === trackType) {
              return nb.building.elevation || 0;
            }
          }
          return trackType === "metro" ? 10 : 0;
        }
      }
      return 0;
    }
    _isGroundLevelCrossing(tile) {
      if (!tile || !tile.building || !tile.trackOverlay) return false;
      const bDef = FACILITY_MAP[tile.building.id];
      const oDef = FACILITY_MAP[tile.trackOverlay.id];
      return !!((bDef == null ? void 0 : bDef.isRoad) && (tile.building.elevation || 0) === 0 && (oDef == null ? void 0 : oDef.isTrack) && (tile.trackOverlay.elevation || 0) === 0);
    }
    _hasGroundTrainNear(gx, gy, radius = 1.85) {
      const r2 = radius * radius;
      const checkList = (list) => {
        for (const tr of list || []) {
          const dx = tr.x - gx;
          const dy = tr.y - gy;
          if (dx * dx + dy * dy > r2) continue;
          const elev = this._getTrackElevation(Math.round(tr.x), Math.round(tr.y), tr.trackType);
          if (elev === 0) return true;
        }
        return false;
      };
      return checkList(this.trains) || checkList(this.metros);
    }
    _pickNextTrack(gx, gy, prevX, prevY, trackType) {
      const opts = [];
      for (const [dx, dy] of DIRS) {
        if (this._tileHasTrack(gx + dx, gy + dy, trackType)) {
          opts.push([gx + dx, gy + dy]);
        }
      }
      if (!opts.length) return null;
      const forward = opts.filter(([nx, ny]) => nx !== prevX || ny !== prevY);
      const pool = forward.length ? forward : opts;
      return pool[Math.floor(this.rng() * pool.length)];
    }
    _pickNextRoad(gx, gy, prevX, prevY) {
      const opts = [];
      for (const [dx, dy] of DIRS) {
        const nb = this.tileAt(gx + dx, gy + dy);
        if (nb && nb.building && FACILITY_MAP[nb.building.id].isRoad) {
          opts.push([nb.x, nb.y]);
        }
      }
      if (!opts.length) return null;
      const forward = opts.filter(([nx, ny]) => nx !== prevX || ny !== prevY);
      const pool = forward.length ? forward : opts;
      return pool[Math.floor(this.rng() * pool.length)];
    }
    _stepRailList(list, dt) {
      var _a;
      for (let i = list.length - 1; i >= 0; i--) {
        const tr = list[i];
        if (tr.dwell > 0) {
          tr.dwell = Math.max(0, tr.dwell - dt);
          continue;
        }
        const curTile = this.tileAt(tr.fromX, tr.fromY);
        const curDef = (curTile == null ? void 0 : curTile.building) ? FACILITY_MAP[curTile.building.id] : null;
        const spdMult = (curDef == null ? void 0 : curDef.isTransitStation) ? 0.58 : 1;
        const isDeadEnd = tr.nextX === tr.fromX && tr.nextY === tr.fromY;
        tr.t += tr.speed * spdMult * dt;
        if (isDeadEnd && tr.t >= 0.72) {
          const oldFromX = tr.fromX;
          const oldFromY = tr.fromY;
          const oldToX = tr.toX;
          const oldToY = tr.toY;
          tr.prevX = oldToX;
          tr.prevY = oldToY;
          tr.fromX = oldToX;
          tr.fromY = oldToY;
          tr.toX = oldFromX;
          tr.toY = oldFromY;
          const fwd = this._pickNextTrack(tr.toX, tr.toY, tr.fromX, tr.fromY, tr.trackType);
          tr.nextX = fwd ? fwd[0] : tr.fromX;
          tr.nextY = fwd ? fwd[1] : tr.fromY;
          tr.t = Math.max(0.18, 1 - tr.t);
          tr.dwell = 0.35;
        } else if (tr.t >= 1) {
          tr.t -= 1;
          const prevX = tr.fromX;
          const prevY = tr.fromY;
          tr.prevX = prevX;
          tr.prevY = prevY;
          tr.fromX = tr.toX;
          tr.fromY = tr.toY;
          if (!this._tileHasTrack(tr.fromX, tr.fromY, tr.trackType)) {
            list.splice(i, 1);
            continue;
          }
          let next = null;
          if (Number.isFinite(tr.nextX) && Number.isFinite(tr.nextY) && (tr.nextX !== prevX || tr.nextY !== prevY) && Math.abs(tr.nextX - tr.fromX) + Math.abs(tr.nextY - tr.fromY) === 1 && this._tileHasTrack(tr.nextX, tr.nextY, tr.trackType)) {
            next = [tr.nextX, tr.nextY];
          } else {
            next = this._pickNextTrack(tr.fromX, tr.fromY, prevX, prevY, tr.trackType);
          }
          if (!next) {
            list.splice(i, 1);
            continue;
          }
          tr.toX = next[0];
          tr.toY = next[1];
          const lookAhead = this._pickNextTrack(tr.toX, tr.toY, tr.fromX, tr.fromY, tr.trackType);
          tr.nextX = lookAhead ? lookAhead[0] : tr.fromX;
          tr.nextY = lookAhead ? lookAhead[1] : tr.fromY;
          const arrivedDef = ((_a = this.tileAt(tr.fromX, tr.fromY)) == null ? void 0 : _a.building) ? FACILITY_MAP[this.tileAt(tr.fromX, tr.fromY).building.id] : null;
          if (arrivedDef == null ? void 0 : arrivedDef.isTransitStation) {
            tr.dwell = 0.4;
          }
        }
        tr.x = tr.fromX + (tr.toX - tr.fromX) * tr.t;
        tr.y = tr.fromY + (tr.toY - tr.fromY) * tr.t;
      }
    }
    _stepEntities(dt) {
      const segMap = /* @__PURE__ */ new Map();
      for (const c of this.cars) {
        const key = c.fromX << 18 | c.fromY << 12 | c.toX << 6 | c.toY;
        let arr = segMap.get(key);
        if (!arr) {
          arr = [];
          segMap.set(key, arr);
        }
        arr.push(c);
      }
      for (let i = this.cars.length - 1; i >= 0; i--) {
        const c = this.cars[i];
        const curTile = this.tileAt(c.fromX, c.fromY);
        const roadMult = this._getRoadSpeedMult(curTile);
        let spacingMult = 1;
        const segKey = c.fromX << 18 | c.fromY << 12 | c.toX << 6 | c.toY;
        const peers = segMap.get(segKey);
        if (peers && peers.length > 1) {
          let minGap = 1;
          for (const other of peers) {
            if (other === c) continue;
            const gap = other.t - c.t;
            if (gap > 0 && gap < minGap) minGap = gap;
          }
          if (minGap < 0.38) {
            spacingMult = minGap < 0.22 ? 0.14 : (minGap - 0.18) / 0.2;
          }
        }
        if (spacingMult > 0 && c.t >= 0.35 && c.t <= 0.72) {
          const nextTile = this.tileAt(c.toX, c.toY);
          if (this._isGroundLevelCrossing(nextTile) && this._hasGroundTrainNear(c.toX, c.toY, 1.85)) {
            spacingMult = 0;
          }
        }
        c.t += c.speed * roadMult * spacingMult * dt;
        if (c.t >= 1) {
          c.t -= 1;
          const prevX = c.fromX;
          const prevY = c.fromY;
          c.fromX = c.toX;
          c.fromY = c.toY;
          const nextCurTile = this.tileAt(c.fromX, c.fromY);
          if (!nextCurTile || !nextCurTile.building || !FACILITY_MAP[nextCurTile.building.id].isRoad) {
            this.cars.splice(i, 1);
            continue;
          }
          const next = this._pickNextRoad(c.fromX, c.fromY, prevX, prevY);
          if (!next) {
            this.cars.splice(i, 1);
            continue;
          }
          c.toX = next[0];
          c.toY = next[1];
          c.dx = c.toX - c.fromX;
          c.dy = c.toY - c.fromY;
        }
        const activeTile = this.tileAt(c.fromX, c.fromY);
        const laneDist = this._getRoadLaneOffset(activeTile);
        const targetOffX = -c.dy * laneDist;
        const targetOffY = c.dx * laneDist;
        const laneRate = Math.min(1, dt * 8.5);
        c.laneOffX += (targetOffX - c.laneOffX) * laneRate;
        c.laneOffY += (targetOffY - c.laneOffY) * laneRate;
        if (c.dx * c.visDx + c.dy * c.visDy < -0.5) {
          c.visDx = c.dx;
          c.visDy = c.dy;
        } else {
          const turnRate = Math.min(1, dt * 11);
          c.visDx += (c.dx - c.visDx) * turnRate;
          c.visDy += (c.dy - c.visDy) * turnRate;
          const vLen = Math.hypot(c.visDx, c.visDy);
          if (vLen > 1e-3) {
            c.visDx /= vLen;
            c.visDy /= vLen;
          } else {
            c.visDx = c.dx;
            c.visDy = c.dy;
          }
        }
        c.x = c.fromX + (c.toX - c.fromX) * c.t;
        c.y = c.fromY + (c.toY - c.fromY) * c.t;
        c.renderX = c.x + c.laneOffX;
        c.renderY = c.y + c.laneOffY;
        c.nx = c.toX;
        c.ny = c.toY;
      }
      this._stepRailList(this.trains, dt);
      this._stepRailList(this.metros, dt);
      for (const hw of this.highwayCars) {
        hw.pos += hw.dir * hw.speed * dt;
        if (hw.dir > 0 && hw.pos > MAX_GRID_SIZE + 2) hw.pos = -2;
        else if (hw.dir < 0 && hw.pos < -2) hw.pos = MAX_GRID_SIZE + 2;
      }
      for (let i = this.walkers.length - 1; i >= 0; i--) {
        const w = this.walkers[i];
        if (w.mode === "road") {
          w.t += w.speed * dt;
          w.stride += w.speed * dt * 14;
          if (w.t >= 1) {
            w.t -= 1;
            const prevX = w.fromX;
            const prevY = w.fromY;
            w.fromX = w.toX;
            w.fromY = w.toY;
            if (!this._isWalkableRoad(w.fromX, w.fromY)) {
              this.walkers.splice(i, 1);
              continue;
            }
            const next = this._pickNextWalkableRoad(w.fromX, w.fromY, prevX, prevY);
            if (!next) {
              this.walkers.splice(i, 1);
              continue;
            }
            w.toX = next[0];
            w.toY = next[1];
            w.dx = w.toX - w.fromX;
            w.dy = w.toY - w.fromY;
          }
          const sideDist = this._getSidewalkOffset(this.tileAt(w.fromX, w.fromY), w.jitter || 0);
          const targetOffX = w.side * -w.dy * sideDist;
          const targetOffY = w.side * w.dx * sideDist;
          const sRate = Math.min(1, dt * 6.5);
          w.sideOffX += (targetOffX - w.sideOffX) * sRate;
          w.sideOffY += (targetOffY - w.sideOffY) * sRate;
          const cx = w.fromX + (w.toX - w.fromX) * w.t;
          const cy = w.fromY + (w.toY - w.fromY) * w.t;
          w.x = cx + w.sideOffX;
          w.y = cy + w.sideOffY;
        } else {
          w.phase += w.speed * dt;
          w.stride += w.speed * dt * 4.5;
          const nx = w.ax + Math.cos(w.phase) * 0.26;
          const ny = w.ay + Math.sin(w.phase * 1.3) * 0.22;
          w.dx = nx - w.x;
          w.dy = ny - w.y;
          w.x = nx;
          w.y = ny;
        }
      }
    }
    // ============ 无头 AI 市长（供 scripts/simulate.mjs 进行长期平衡性与稳定性模拟） ============
    stepBot() {
      for (const q of this.getQuestStates()) {
        if (q.canClaim) this.claimQuest(q.id);
      }
      if (this.pendingEvent) {
        this.resolveEvent(this.cash >= 600 ? "A" : "B");
      }
      const roadAdjEmpty = [];
      const anyEmpty = [];
      for (const t of this.grid) {
        if (!t.unlocked || t.terrain === "water" || t.building) continue;
        anyEmpty.push(t);
        if (this.isAdjacentToRoad(t.x, t.y)) roadAdjEmpty.push(t);
      }
      if (anyEmpty.length < 22 && this.cash >= 1300) {
        const nextExp = this.getExpandableSectors({ adjacentOnly: true }).find((e) => e.ok);
        if (nextExp) return this.expandSector(nextExp.def.sx, nextExp.def.sy).ok;
      }
      if (!anyEmpty.length) return false;
      const pickBest = (list, preferWater = false) => {
        if (!list.length) return null;
        if (preferWater) {
          const w = list.filter((t) => this.isAdjacentToWater(t.x, t.y));
          if (w.length) return w[Math.floor(this.rng() * w.length)];
        }
        return list[Math.floor(this.rng() * list.length)];
      };
      if (this.stats.powerDemand + 18 >= this.stats.powerSupply) {
        const id = this.mayorTier >= 3 && this.cash >= 880 ? "fusion_dome" : this.mayorTier >= 2 && this.cash >= 460 ? "solar_plant" : this.cash >= 280 ? "substation" : "wind_turbine";
        const t = pickBest(anyEmpty);
        if (t && this.canBuild(t.x, t.y, id).ok) return this.build(t.x, t.y, id).ok;
      }
      if (this.stats.waterDemand + 18 >= this.stats.waterSupply) {
        const id = this.mayorTier >= 2 && this.cash >= 720 ? "water_plant" : this.cash >= 420 ? "water_pump" : "water_tower";
        const t = pickBest(anyEmpty, id === "water_pump" || id === "water_plant");
        if (t && this.canBuild(t.x, t.y, id).ok) return this.build(t.x, t.y, id).ok;
      }
      if (roadAdjEmpty.length < 4) {
        const roadNext = anyEmpty.filter((t2) => this.isAdjacentToRoad(t2.x, t2.y));
        const t = pickBest(roadNext.length ? roadNext : anyEmpty);
        const id = this.cash >= 260 ? "avenue" : "road";
        if (t && this.canBuild(t.x, t.y, id).ok) return this.build(t.x, t.y, id).ok;
      }
      const svcPlan = [
        ["fire_station", 1, 1],
        ["park", 1, 2],
        ["police_station", 1, 1],
        ["school", 1, 1],
        ["plaza", 1, 1],
        ["aquarium", 1, 1],
        ["bus_stop", 1, 1],
        ["hospital", 2, 1],
        ["metro_station", 2, 1],
        ["rail_hub", 2, 1],
        ["water_park", 2, 1],
        ["sports_arena", 2, 1],
        ["grand_hotel", 2, 1],
        ["university", 3, 1],
        ["stadium", 3, 1],
        ["central_park", 3, 1],
        ["tower", 3, 1]
      ];
      for (const [id, tier, minCount] of svcPlan) {
        if (this.mayorTier >= tier && (this.stats.counts[id] || 0) < minCount) {
          const t = pickBest(FACILITY_MAP[id].needsRoad ? roadAdjEmpty : anyEmpty);
          if (t && this.canBuild(t.x, t.y, id).ok) return this.build(t.x, t.y, id).ok;
        }
      }
      const r = (this.stats.counts.residential || 0) + (this.stats.counts.villa || 0);
      const c = this.stats.counts.commercial || 0;
      const ind = this.stats.counts.industrial || 0;
      let zoneId = r >= 3 && (this.stats.counts.villa || 0) < Math.floor(r / 3) ? "villa" : "residential";
      if (r >= 2 && c < Math.max(1, Math.floor(r * 0.6))) zoneId = "commercial";
      else if (r >= 2 && ind < Math.max(1, Math.floor(r * 0.45))) zoneId = "industrial";
      const spot = pickBest(roadAdjEmpty);
      if (spot && this.canBuild(spot.x, spot.y, zoneId).ok) {
        return this.build(spot.x, spot.y, zoneId).ok;
      }
      const ext = pickBest(roadAdjEmpty);
      if (ext && this.canBuild(ext.x, ext.y, "road").ok) {
        return this.build(ext.x, ext.y, "road").ok;
      }
      return false;
    }
  };

  // src/tutorial.js
  var GUIDELINE_STEPS = [
    {
      id: "intro",
      chapter: "01",
      chapterTitle: "\u5C0F\u9547\u521D\u5EFA",
      title: "\u5C31\u4EFB\u65B0\u5E02\u957F",
      shortTask: "\u5F00\u542F\u5EFA\u57CE\u4E4B\u65C5",
      panel: null,
      facility: null,
      advisorRole: "secretary",
      targetCount: 1,
      rewardBills: 0,
      rewardCash: 0,
      speech: () => "\u6B22\u8FCE\u5C31\u4EFB\u5E02\u957F\uFF01\u73B0\u5728\u5C31\u5F00\u59CB\u5EFA\u8BBE\u4E00\u5EA7\u5B8F\u4F1F\u7684\u7406\u60F3\u90FD\u5E02\u5427\uFF01"
    },
    {
      id: "road",
      chapter: "01",
      title: "\u94FA\u8BBE\u57CE\u5E02\u9053\u8DEF",
      shortTask: "\u94FA\u8BBE\u57CE\u5E02\u9053\u8DEF",
      panel: "road",
      facility: "road",
      advisorRole: "secretary",
      targetCount: 2,
      rewardBills: 0,
      rewardCash: 0,
      highlightKeyword: "\u9053\u8DEF\u6309\u94AE",
      speech: () => "\u60A8\u597D\u5E02\u957F\uFF01\u73B0\u5728\u5C31\u5F00\u59CB\u5EFA\u8BBE\u4E00\u5EA7\u5B8F\u4F1F\u7684\u90FD\u5E02\u5427\uFF01\u8BF7\u60A8\u70B9\u51FB\u53F3\u4E0B\u89D2\u9053\u8DEF\u6309\u94AE\u5148\u8FDB\u884C\u9053\u8DEF\u5EFA\u8BBE\u5427"
    },
    {
      id: "residential",
      chapter: "01",
      title: "\u5EFA\u9020\u9996\u6279\u4F4F\u5B85",
      shortTask: "\u6CBF\u9053\u8DEF\u5EFA3\u4E2A\u4F4F\u5B85",
      panel: "zones",
      facility: "residential",
      advisorRole: "secretary",
      trayAdvisorRole: "foreman",
      targetCount: 3,
      rewardBills: 2,
      rewardCash: 150,
      speech: () => "\u8BA9\u6211\u4EEC\u5EFA\u9020\u4E00\u4E9B\u4F4F\u5B85\u5427\uFF01\u8BF7\u70B9\u51FB\u53F3\u4E0B\u89D2\u4F4F\u5B85\u6309\u94AE\uFF0C\u5728\u9053\u8DEF\u65C1\u5B89\u7F6E3\u5EA7\u6E29\u99A8\u4F4F\u5B85\u3002"
    },
    {
      id: "power",
      chapter: "01",
      title: "\u70B9\u4EAE\u57CE\u5E02\u7535\u7F51",
      shortTask: "\u6CBF\u9053\u8DEF\u5EFA1\u4E2A\u7535\u5382",
      panel: "power",
      facility: "wind_turbine",
      autoBlueprint: "power",
      advisorRole: "secretary",
      trayAdvisorRole: "power",
      targetCount: 1,
      rewardBills: 2,
      rewardCash: 180,
      speech: () => "\u6709\u4E0D\u5C11\u6A21\u62DF\u5E02\u6C11\u5165\u4F4F\u4E86\uFF01\u5E02\u6C11\u53CD\u6620\u9700\u8981\u901A\u7535\uFF0C\u63A5\u4E0B\u6765\u6211\u4EEC\u6765\u5EFA\u9020\u7535\u5382\u5427\uFF01"
    },
    {
      id: "water",
      chapter: "01",
      title: "\u63A5\u901A\u57CE\u5E02\u4F9B\u6C34",
      shortTask: "\u6CBF\u9053\u8DEF\u5EFA1\u4E2A\u6C34\u5854",
      panel: "water",
      facility: "water_tower",
      autoBlueprint: "water",
      advisorRole: "secretary",
      trayAdvisorRole: "water",
      targetCount: 1,
      rewardBills: 2,
      rewardCash: 180,
      speech: () => "\u6211\u4EEC\u7684\u5C0F\u9547\u6210\u529F\u6709\u4E86\u81EA\u5DF1\u7684\u7535\u529B\u7CFB\u7EDF\uFF01\u5E02\u6C11\u90FD\u70B9\u4EAE\u4E86\u81EA\u5DF1\u7684\u706F\u3002\u53EA\u8981\u6211\u4EEC\u7EE7\u7EED\u628A\u6C34\u5382\u5EFA\u9020\u4E00\u4E0B\u5C31\u597D\u5566\uFF01"
    },
    {
      id: "visit",
      chapter: "01",
      title: "\u89C2\u6469\u793A\u8303\u57CE\u5E02",
      shortTask: "\u89C2\u64691\u4E2A\u57CE\u5E02",
      panel: null,
      facility: null,
      advisorRole: "secretary",
      targetCount: 1,
      rewardBills: 2,
      rewardCash: 0,
      speech: () => "\u90BB\u8FD1\u5E02\u957F\u5411\u60A8\u53D1\u51FA\u9080\u8BF7\uFF0C\u8BF7\u60A8\u53BB\u770B\u770B\u4ED6\u4EEC\u7684\u6A21\u62DF\u57CE\u5E02\uFF01"
    },
    {
      id: "finale",
      chapter: "01",
      title: "\u9886\u53D6\u5EFA\u57CE\u5609\u5956",
      shortTask: `\u9886\u53D6 $${GUIDELINE_REWARD} \u5EFA\u57CE\u542F\u52A8\u91D1`,
      panel: null,
      facility: null,
      advisorRole: "secretary",
      targetCount: 1,
      rewardBills: 4,
      rewardCash: GUIDELINE_REWARD,
      speech: () => `\u5E26\u7740\u65B0\u7684\u601D\u8DEF\u4E0E\u4FE1\u5FC3\uFF0C\u9886\u53D6 $${GUIDELINE_REWARD} \u5EFA\u57CE\u542F\u52A8\u91D1\uFF0C\u628A\u60A8\u7684\u6A21\u62DF\u57CE\u5E02\u5EFA\u8BBE\u5F97\u66F4\u7CBE\u5F69\uFF01`
    }
  ];
  var GuidelineController = class {
    constructor() {
      this.active = false;
      this.completed = false;
      this.stepIndex = 0;
      this.introTimer = 0;
      this.stepTimer = 0;
      this.baseRoadCount = 4;
      this.rewardClaimed = false;
      this.visitedShowcase = false;
      this.readyToClaim = false;
    }
    start(engine, { skipIntro = false } = {}) {
      this.active = true;
      this.completed = false;
      this.stepIndex = skipIntro ? 1 : 0;
      this.introTimer = 0;
      this.stepTimer = 0;
      this.baseRoadCount = engine ? engine.stats.roadCount : 4;
      this.rewardClaimed = false;
      this.visitedShowcase = false;
      this.readyToClaim = false;
      if (engine) {
        engine.tutorialDone = false;
        this.syncProgress(engine, { autoAdvance: false });
      }
    }
    stop(engine, markDone = true) {
      this.active = false;
      this.readyToClaim = false;
      if (markDone) {
        this.completed = true;
        if (engine) engine.tutorialDone = true;
      }
    }
    dismissIntro() {
      if (this.active && this.currentStep && this.currentStep.id === "intro") {
        this.stepIndex = 1;
        this.stepTimer = 0;
        this.readyToClaim = false;
        return true;
      }
      return false;
    }
    get currentStep() {
      if (!this.active) return null;
      return GUIDELINE_STEPS[this.stepIndex] || null;
    }
    get isIntro() {
      return this.active && this.currentStep && this.currentStep.id === "intro";
    }
    // 右下角渐进解锁按钮状态（与参考视频完全一致：道路 -> 住宅 -> 市政水电）
    getUnlockedButtons() {
      if (!this.active) {
        return { road: true, zones: true, services: true };
      }
      const idx = this.stepIndex;
      return {
        road: idx >= 1,
        zones: idx >= 2,
        services: idx >= 3
      };
    }
    step(dt, engine) {
      if (!this.active) return null;
      this.stepTimer += dt;
      if (this.isIntro) {
        this.introTimer += dt;
        if (this.introTimer >= 2.2) {
          this.stepIndex = 1;
          this.stepTimer = 0;
          return { advanced: true, step: this.currentStep };
        }
        return null;
      }
      return null;
    }
    getProgress(engine) {
      const st = this.currentStep;
      if (!st || !engine) return { cur: 0, target: 1, done: false };
      const s = engine.stats;
      if (st.id === "road") {
        const cur = Math.max(0, s.roadCount - this.baseRoadCount);
        return { cur: Math.min(st.targetCount, cur), target: st.targetCount, done: cur >= st.targetCount };
      }
      if (st.id === "residential") {
        const cur = s.counts.residential || 0;
        return { cur: Math.min(st.targetCount, cur), target: st.targetCount, done: cur >= st.targetCount };
      }
      if (st.id === "power") {
        const cur = s.powerFacilities || 0;
        return { cur: Math.min(st.targetCount, cur), target: st.targetCount, done: cur >= st.targetCount };
      }
      if (st.id === "water") {
        const cur = s.waterFacilities || 0;
        return { cur: Math.min(st.targetCount, cur), target: st.targetCount, done: cur >= st.targetCount };
      }
      if (st.id === "visit") {
        const cur = this.visitedShowcase ? 1 : 0;
        return { cur, target: 1, done: this.visitedShowcase };
      }
      if (st.id === "finale") {
        return { cur: this.rewardClaimed ? 1 : 0, target: 1, done: this.rewardClaimed };
      }
      return { cur: 0, target: 1, done: false };
    }
    // autoAdvance=true 用于无头测试；交互 UI 下 residential/power/water 会先亮起绿色 ✓ 等玩家点击任务胶囊领奖飞钞！
    syncProgress(engine, { autoAdvance = true } = {}) {
      if (!this.active || !engine || this.isIntro) return null;
      let advanced = false;
      while (this.active && this.currentStep && this.currentStep.id !== "finale") {
        const st = this.currentStep;
        const prog = this.getProgress(engine);
        if (!prog.done) {
          this.readyToClaim = false;
          break;
        }
        const needsClickClaim = !autoAdvance && (st.id === "residential" || st.id === "power" || st.id === "water");
        if (needsClickClaim) {
          this.readyToClaim = true;
          break;
        }
        this.stepIndex += 1;
        this.stepTimer = 0;
        this.readyToClaim = false;
        advanced = true;
        if (this.stepIndex >= GUIDELINE_STEPS.length) {
          this.stop(engine, true);
          break;
        }
      }
      return advanced ? { advanced: true, step: this.currentStep } : { advanced: false, readyToClaim: this.readyToClaim };
    }
    // 玩家点击左下角绿色 ✓ 任务胶囊领取本步骤钞票与金币奖励并进入下一步
    claimStepReward(engine) {
      if (!this.active || !this.currentStep || !engine) return { ok: false };
      const st = this.currentStep;
      if (st.id === "finale") return this.claimReward(engine);
      const prog = this.getProgress(engine);
      if (!prog.done) return { ok: false };
      const bills = st.rewardBills || 0;
      const cash = st.rewardCash || 0;
      if (bills > 0 || cash > 0) {
        engine.grantBonus(cash, `\u5B8C\u6210\uFF1A${st.shortTask}`, bills);
      }
      this.readyToClaim = false;
      this.stepIndex += 1;
      this.stepTimer = 0;
      if (this.stepIndex >= GUIDELINE_STEPS.length) {
        this.stop(engine, true);
      }
      return { ok: true, bills, cash, nextStep: this.currentStep };
    }
    markShowcaseVisited(engine) {
      this.visitedShowcase = true;
      if (this.active && this.currentStep && this.currentStep.id === "visit") {
        this.stepIndex += 1;
        this.stepTimer = 0;
        this.readyToClaim = false;
        if (engine) engine.grantBonus(0, "\u5B8C\u6210\uFF1A\u89C2\u6469\u793A\u8303\u57CE\u5E02", 2);
      }
    }
    claimReward(engine) {
      if (!this.active || this.rewardClaimed || !engine) return { ok: false };
      this.rewardClaimed = true;
      engine.grantBonus(GUIDELINE_REWARD, "\u65B0\u4EFB\u5E02\u957F\u5EFA\u57CE\u5609\u5956", 4);
      this.stop(engine, true);
      return { ok: true, reward: GUIDELINE_REWARD, bills: 4 };
    }
    // 动态计算当前引导步骤在中心 16×16 城区上的推荐高亮地块（精准贴合高速入城口 -> 十字道路 -> 临路住宅/电厂/水塔）
    getTargetTiles(engine) {
      var _a, _b, _c;
      const st = this.currentStep;
      if (!st || !engine || st.id === "intro" || st.id === "visit" || st.id === "finale") return [];
      const [hx, hy] = engine.stats.cityHallPos;
      const valid = (x, y, facId) => engine.canBuild(x, y, facId).ok;
      if (st.id === "road") {
        const row = (_a = engine.mapDef.highwayRow) != null ? _a : hy + 1;
        const seg1 = [
          [hx - 5, row],
          [hx - 4, row],
          [hx - 3, row],
          [hx - 2, row]
        ].filter(([x, y]) => valid(x, y, "road"));
        if (seg1.length >= 2) return seg1.map(([x, y]) => ({ x, y }));
        const seg2 = [
          [hx - 2, row + 1],
          [hx - 2, row + 2],
          [hx - 2, row + 3]
        ].filter(([x, y]) => valid(x, y, "road"));
        if (seg2.length >= 2) return seg2.map(([x, y]) => ({ x, y }));
        const out = [];
        for (const t of engine.grid) {
          if (valid(t.x, t.y, "road") && engine.isAdjacentToRoad(t.x, t.y)) {
            out.push({ x: t.x, y: t.y });
            if (out.length >= 3) break;
          }
        }
        return out;
      }
      if (st.id === "residential") {
        const row = (_b = engine.mapDef.highwayRow) != null ? _b : hy + 1;
        const pref = [
          [hx - 3, row + 1],
          [hx - 2, row + 1],
          [hx - 1, row + 1],
          [hx - 3, row - 1],
          [hx - 2, row - 1],
          [hx - 1, row - 1],
          [hx - 1, hy],
          [hx + 1, hy]
        ];
        const out = [];
        const seen = /* @__PURE__ */ new Set();
        for (const [x, y] of pref) {
          const k = `${x},${y}`;
          if (!seen.has(k) && valid(x, y, "residential") && engine.isAdjacentToRoad(x, y)) {
            seen.add(k);
            out.push({ x, y });
            if (out.length >= 3) break;
          }
        }
        if (!out.length) {
          for (const t of engine.grid) {
            if (valid(t.x, t.y, "residential") && engine.isAdjacentToRoad(t.x, t.y)) {
              out.push({ x: t.x, y: t.y });
              if (out.length >= 3) break;
            }
          }
        }
        return out;
      }
      if (st.id === "power" || st.id === "water") {
        const facId = st.facility;
        const row = (_c = engine.mapDef.highwayRow) != null ? _c : hy + 1;
        const pref = st.id === "power" ? [
          [hx - 4, row - 1],
          [hx - 3, row - 1],
          [hx - 3, hy - 1],
          [hx - 4, row + 1],
          [hx - 2, hy - 2]
        ] : [
          [hx - 4, row + 1],
          [hx - 3, row - 1],
          [hx - 3, hy],
          [hx - 2, hy],
          [hx + 2, hy + 2]
        ];
        for (const [x, y] of pref) {
          if (valid(x, y, facId) && engine.isAdjacentToRoad(x, y)) return [{ x, y }];
        }
        for (const [x, y] of pref) {
          if (valid(x, y, facId)) return [{ x, y }];
        }
        for (const t of engine.grid) {
          if (valid(t.x, t.y, facId)) return [{ x: t.x, y: t.y }];
        }
      }
      return [];
    }
  };
  function createShowcaseCity(mapId = "sunny_bay") {
    let seed = 884217;
    const rng = () => {
      seed = seed * 1664525 + 1013904223 >>> 0;
      return seed / 4294967296;
    };
    const eng = new CityEngine({ mapId, cityName: "\u5929\u9645\u6E7E\u5927\u90FD\u4F1A", rng, suppressDiscoveries: true });
    eng.mayorTier = 5;
    eng.displayLevel = 36;
    eng.displayPopLabel = "2.86\u4E07";
    eng.displayRating = 496;
    eng.cash = 25e4;
    eng.cityBills = 56;
    eng.cityGems = 100;
    eng.day = 48;
    eng.tutorialDone = true;
    eng.expandSector(4, 2);
    eng.expandSector(4, 3);
    eng.expandSector(2, 4);
    eng.expandSector(3, 4);
    eng.expandSector(1, 2);
    const O = CORE_OFFSET;
    for (let x = O - 6; x <= O + 22; x++) {
      eng.build(x, O + 1, "highway", { elevation: 0 });
    }
    const roadRows = [O + 4, O + 7, O + 10, O + 13];
    const roadCols = [O + 2, O + 5, O + 8, O + 11, O + 14];
    for (const ry of roadRows) {
      for (let x = O; x <= O + 15; x++) eng.build(x, ry, "avenue");
    }
    for (const rx of roadCols) {
      for (let y = O + 2; y <= O + 15; y++) eng.build(rx, y, "avenue");
    }
    for (let x = O + 15; x <= O + 22; x++) {
      eng.build(x, O + 7, "avenue");
    }
    for (let y = O + 4; y <= O + 12; y++) {
      eng.build(O + 21, y, "avenue");
    }
    eng.build(O + 10, O + 8, "rail_hub");
    for (let x = O + 11; x <= O + 23; x++) {
      eng.build(x, O + 8, "rail_track", { elevation: 0 });
    }
    for (let y = O + 8; y <= O + 13; y++) {
      eng.build(O + 23, y, "rail_track", { elevation: 0 });
    }
    for (let x = O + 9; x >= O - 4; x--) {
      eng.build(x, O + 8, "rail_track", { elevation: 10 });
    }
    eng.build(O + 4, O + 5, "metro_station");
    eng.build(O + 12, O + 11, "metro_station");
    for (let x = O + 5; x <= O + 12; x++) {
      eng.build(x, O + 5, "metro_track", { elevation: 10 });
    }
    for (let y = O + 6; y <= O + 10; y++) {
      eng.build(O + 12, y, "metro_track", { elevation: 10 });
    }
    for (let x = O + 4; x <= O + 11; x++) {
      eng.build(x, O + 11, "metro_track", { elevation: 10 });
    }
    for (let y = O + 6; y <= O + 10; y++) {
      eng.build(O + 4, y, "metro_track", { elevation: 10 });
    }
    const layout = [
      [O + 0, O + 3, "power_plant"],
      [O + 1, O + 3, "water_plant"],
      [O + 3, O + 3, "substation"],
      [O + 4, O + 3, "grand_hotel"],
      [O + 6, O + 3, "university"],
      [O + 7, O + 3, "commercial"],
      [O + 9, O + 3, "wind_turbine"],
      [O + 10, O + 3, "solar_plant"],
      [O + 12, O + 3, "fusion_dome"],
      [O + 1, O + 5, "residential"],
      [O + 3, O + 5, "commercial"],
      [O + 6, O + 5, "commercial"],
      [O + 7, O + 5, "hospital"],
      [O + 9, O + 5, "commercial"],
      [O + 10, O + 5, "school"],
      [O + 13, O + 5, "grand_hotel"],
      [O + 0, O + 6, "residential"],
      [O + 1, O + 6, "residential"],
      [O + 3, O + 6, "park"],
      [O + 6, O + 6, "residential"],
      [O + 9, O + 6, "park"],
      [O + 10, O + 6, "commercial"],
      [O + 13, O + 6, "fire_station"],
      [O + 0, O + 8, "police_station"],
      [O + 1, O + 8, "sports_arena"],
      [O + 3, O + 8, "stadium"],
      [O + 6, O + 8, "central_park"],
      [O + 7, O + 8, "plaza"],
      [O + 9, O + 8, "bus_stop"],
      [O + 1, O + 9, "water_park"],
      [O + 3, O + 9, "aquarium"],
      [O + 6, O + 9, "villa"],
      [O + 7, O + 9, "residential"],
      [O + 9, O + 9, "industrial"],
      [O + 10, O + 9, "tower"],
      [O + 13, O + 9, "villa"],
      [O + 1, O + 11, "water_pump"],
      [O + 3, O + 11, "villa"],
      [O + 6, O + 12, "residential"],
      [O + 7, O + 12, "commercial"],
      [O + 9, O + 12, "villa"],
      [O + 10, O + 12, "park"],
      // 跨河东岸新城 CBD 组团
      [O + 20, O + 6, "commercial"],
      [O + 22, O + 6, "grand_hotel"],
      [O + 20, O + 9, "residential"],
      [O + 22, O + 9, "park"],
      [O + 20, O + 10, "villa"],
      [O + 22, O + 10, "commercial"]
    ];
    for (const [x, y, id] of layout) {
      eng.build(x, y, id);
    }
    const tallCommercials = /* @__PURE__ */ new Set([
      `${O + 3},${O + 5}`,
      `${O + 6},${O + 5}`,
      `${O + 9},${O + 5}`,
      `${O + 20},${O + 6}`,
      `${O + 22},${O + 10}`
    ]);
    for (const t of eng.grid) {
      if (!t.building) continue;
      const key = `${t.x},${t.y}`;
      if (t.building.id === "city_hall") t.building.level = 3;
      if (t.building.id === "commercial") {
        t.building.level = tallCommercials.has(key) ? 3 : 2;
        t.building.jobs = t.building.level === 3 ? 105 : 46;
      } else if (t.building.id === "industrial") {
        t.building.level = 3;
        t.building.cleanTech = true;
        t.building.jobs = 118;
      } else if (t.building.id === "residential") {
        t.building.level = (t.x + t.y) % 2 === 0 ? 3 : 2;
        t.building.pop = t.building.level === 3 ? 156 : 74;
      } else if (t.building.id === "villa") {
        t.building.level = 3;
        t.building.pop = 148;
      }
    }
    eng.policies.green_subsidy = true;
    eng.policies.free_transit = true;
    eng.policies.night_market = true;
    eng.lightingMode = "day";
    eng.recompute();
    eng._syncAmbientEntities();
    eng.drainEvents();
    return eng;
  }

  // src/vfx.js
  var VFXSystem = class {
    constructor() {
      this.particles = [];
      this.popups = [];
      this.banners = [];
      this.beams = [];
      this.holograms = [];
      this.rings = [];
      this.networkPulses = [];
      this.hudFlyers = [];
      this.tileBounces = /* @__PURE__ */ new Map();
      this.clouds = [];
      this.birds = [];
      this.portal = null;
      this.time = 0;
      this._initClouds();
      this._initBirds();
    }
    _initClouds() {
      this.clouds = [];
      for (let i = 0; i < 4; i++) {
        this.clouds.push({
          x: Math.random() * 540 - 40,
          y: 120 + Math.random() * 260,
          r: 24 + Math.random() * 26,
          speed: 3.2 + Math.random() * 4.5,
          alpha: 0.08 + Math.random() * 0.06
        });
      }
    }
    _initBirds() {
      this.birds = [];
      for (let i = 0; i < 4; i++) {
        this.birds.push({
          x: Math.random() * 520 - 20,
          y: 560 + Math.random() * 190,
          vx: 13 + Math.random() * 11,
          vy: -2.5 + Math.random() * 5,
          phase: Math.random() * Math.PI * 2,
          size: 3.2 + Math.random() * 1.6
        });
      }
    }
    reset() {
      this.particles = [];
      this.popups = [];
      this.banners = [];
      this.beams = [];
      this.holograms = [];
      this.rings = [];
      this.networkPulses = [];
      this.hudFlyers = [];
      this.tileBounces.clear();
    }
    startPortal(onMid) {
      this.portal = { phase: "in", t: 0, dur: 0.44, onMid, firedMid: false };
    }
    addBanner(text, color = "#38BDF8", sub = "") {
      this.banners.unshift({ text, sub, color, t: 0, dur: 2.6 });
      if (this.banners.length > 2) this.banners.length = 2;
    }
    addPopup(gx, gy, text, color = "#FBBF24", size = 14) {
      this.popups.push({
        gx,
        gy,
        ox: (Math.random() - 0.5) * 14,
        oy: -22,
        vy: -32,
        text,
        color,
        size,
        t: 0,
        dur: 1.4
      });
      if (this.popups.length > 40) this.popups.shift();
    }
    addBeam(gx, gy, color = "#FEF08A") {
      this.beams.push({ gx, gy, color, t: 0, dur: 0.78 });
      if (this.beams.length > 14) this.beams.shift();
    }
    addHologram(gx, gy, color = "#38BDF8") {
      this.holograms.push({ gx, gy, color, t: 0, dur: 0.52 });
      if (this.holograms.length > 12) this.holograms.shift();
    }
    addRing(gx, gy, color = "#34D399", maxR = 1.8) {
      this.rings.push({ gx, gy, color, maxR, t: 0, dur: 0.58 });
      if (this.rings.length > 16) this.rings.shift();
    }
    addNetworkPulse(gx, gy, kind = "power") {
      this.networkPulses.push({
        gx,
        gy,
        kind,
        color: kind === "power" ? "#FACC15" : "#38BDF8",
        t: 0,
        dur: 1.25
      });
      if (this.networkPulses.length > 6) this.networkPulses.shift();
    }
    // kind: 'coin' | 'bill' | 'xp' | 'pop'
    spawnHudFlyers(fromX, fromY, toX, toY, kind = "coin", count = 6) {
      for (let i = 0; i < count; i++) {
        this.hudFlyers.push({
          x0: fromX + (Math.random() - 0.5) * 32,
          y0: fromY + (Math.random() - 0.5) * 20,
          x1: toX,
          y1: toY,
          kind,
          delay: i * 0.05,
          t: 0,
          dur: 0.58 + Math.random() * 0.16
        });
      }
    }
    spawnHudCoins(fromX, fromY, toX = 420, toY = 90, count = 7) {
      this.spawnHudFlyers(fromX, fromY, toX, toY, "coin", count);
    }
    spawnBurst(gx, gy, color, count = 14, kind = "spark") {
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.45;
        const spd = kind === "dust" ? 22 + Math.random() * 34 : 32 + Math.random() * 58;
        this.particles.push({
          gx,
          gy,
          ox: (Math.random() - 0.5) * 10,
          oy: -6 + (Math.random() - 0.5) * 6,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd * 0.58 - (kind === "confetti" ? 72 : kind === "firework" ? 88 : 30),
          g: kind === "dust" ? 32 : 108,
          r: kind === "dust" ? 4.4 + Math.random() * 4.4 : 2.4 + Math.random() * 2.8,
          color,
          kind,
          t: 0,
          dur: 0.52 + Math.random() * 0.42
        });
      }
      if (this.particles.length > 260) {
        this.particles.splice(0, this.particles.length - 260);
      }
    }
    bounceTile(idx) {
      this.tileBounces.set(idx, { t: 0, dur: 0.46 });
    }
    getTileScale(idx) {
      const b = this.tileBounces.get(idx);
      if (!b) return 1;
      const p = Math.min(1, b.t / b.dur);
      return 0.52 + 0.48 * (1 - Math.cos(p * Math.PI * 1.8) * (1 - p));
    }
    handleEvents(events, projectFn = null) {
      if (!events || !events.length) return;
      for (const ev of events) {
        if (ev.type === "build") {
          this.bounceTile(ev.idx);
          this.spawnBurst(ev.x, ev.y, ev.isRoad ? "#E2E8F0" : "#F8FAFC", ev.isRoad ? 9 : 16, "dust");
          this.addRing(ev.x, ev.y, ev.isRoad ? "#FDE68A" : ev.color || "#34D399", ev.isRoad ? 1.05 : 1.9);
          if (!ev.isRoad) {
            this.addHologram(ev.x, ev.y, "#38BDF8");
            this.addBeam(ev.x, ev.y, ev.networkPulse === "water" ? "#38BDF8" : "#FEF08A");
            this.spawnBurst(ev.x, ev.y, "#FEF08A", 14, "firework");
            if (projectFn) {
              const [sx, sy] = projectFn(ev.x, ev.y);
              if (ev.popDelta > 0) {
                this.spawnHudFlyers(sx, sy - 24, 178, 30, "pop", 5);
              }
              this.spawnHudFlyers(sx, sy - 18, 36, 36, "xp", 4);
            }
          }
          if (ev.networkPulse) {
            this.addNetworkPulse(ev.x, ev.y, ev.networkPulse);
          }
          if (ev.popDelta > 0) {
            this.addPopup(ev.x, ev.y, `\u{1F465} +${ev.popDelta}`, "#7DD3FC", 15);
          } else if (ev.powerGen > 0) {
            this.addPopup(ev.x, ev.y, `\u26A1 +${ev.powerGen}`, "#FDE047", 15);
          } else if (ev.waterGen > 0) {
            this.addPopup(ev.x, ev.y, `\u{1F4A7} +${ev.waterGen}`, "#38BDF8", 15);
          } else if (ev.cost > 0) {
            this.addPopup(ev.x, ev.y, `-$${ev.cost}`, "#FDE68A", 13);
          }
        } else if (ev.type === "bulldoze") {
          this.spawnBurst(ev.x, ev.y, "#CBD5E1", 14, "dust");
          this.addRing(ev.x, ev.y, "#FB7185", 1.25);
          if (ev.refund > 0) this.addPopup(ev.x, ev.y, `+$${ev.refund}`, "#86EFAC", 13);
        } else if (ev.type === "upgrade") {
          this.bounceTile(ev.idx);
          this.addHologram(ev.x, ev.y, "#38BDF8");
          this.addBeam(ev.x, ev.y, "#FBBF24");
          this.addRing(ev.x, ev.y, "#FDE047", 2.1);
          this.spawnBurst(ev.x, ev.y, "#FBBF24", 18, "confetti");
          this.addPopup(ev.x, ev.y, `\u2605 Lv.${ev.level}`, "#FDE047", 15);
        } else if (ev.type === "dayTick") {
          if (ev.net !== 0) {
            this.addPopup(
              ev.hallX,
              ev.hallY,
              `${ev.net >= 0 ? "+" : "-"}$${Math.abs(Math.round(ev.net))}`,
              ev.net >= 0 ? "#4ADE80" : "#FB7185",
              14
            );
          }
        } else if (ev.type === "tierUp") {
          this.addBeam(ev.hallX, ev.hallY, "#FDE047");
          this.spawnBurst(ev.hallX, ev.hallY, "#FBBF24", 28, "confetti");
          this.spawnHudFlyers(240, 320, 412, 92, "coin", 9);
          this.spawnHudFlyers(240, 320, 36, 36, "xp", 6);
          this.addBanner(`\u664B\u5347 Lv.${ev.tier} \xB7 ${ev.title}\uFF01`, "#FBBF24", `\u5E02\u957F\u5EFA\u8BBE\u62E8\u6B3E +$${ev.grant.toLocaleString()}`);
        } else if (ev.type === "questClaim") {
          this.addBeam(ev.hallX, ev.hallY, "#34D399");
          this.spawnBurst(ev.hallX, ev.hallY, "#34D399", 18, "confetti");
          if (ev.bills > 0) this.spawnHudFlyers(110, 740, 412, 62, "bill", 5);
          if (ev.reward > 0) this.spawnHudFlyers(110, 740, 412, 92, "coin", 6);
          this.spawnHudFlyers(110, 740, 36, 36, "xp", 5);
        } else if (ev.type === "discovery") {
          this.spawnHudFlyers(240, 340, 412, 52, "xp", 6);
          this.addBanner(`\u{1F393} ${ev.title}`, ev.color || "#34D399", `${ev.tip.slice(0, 26)} +$${ev.reward}`);
        } else if (ev.type === "festival") {
          this.addBeam(ev.x, ev.y, "#F472B6");
          this.addRing(ev.x, ev.y, "#FDE047", 3.4);
          this.spawnBurst(ev.x, ev.y, "#F472B6", 24, "firework");
          this.spawnBurst(ev.x, ev.y, "#FDE047", 18, "confetti");
          this.addPopup(ev.x, ev.y, "\u{1F386} \u5E02\u6C11\u76DB\u4F1A\uFF01", "#FDE047", 16);
          this.addBanner(`\u{1F386} ${ev.name}\u76DB\u4F1A\u5F00\u5E55\uFF01`, "#F472B6", "\u5168\u57CE\u5E78\u798F +8 \xB7 3\u65E5\u6587\u65C5\u6D88\u8D39\u5927\u5E45\u5347\u6E29");
        } else if (ev.type === "ecoFilter") {
          this.addHologram(ev.x, ev.y, "#34D399");
          this.addRing(ev.x, ev.y, "#34D399", 2.2);
          this.spawnBurst(ev.x, ev.y, "#34D399", 16, "spark");
          this.addPopup(ev.x, ev.y, "\u{1F33F} \u51CF\u6C61 -40%", "#4ADE80", 14);
        } else if (ev.type === "expandLand") {
          this.addHologram(ev.centerX, ev.centerY, "#34D399");
          this.addBeam(ev.centerX, ev.centerY, "#FDE047");
          this.addRing(ev.centerX, ev.centerY, "#34D399", 3.6);
          this.spawnBurst(ev.centerX, ev.centerY, "#FDE047", 26, "confetti");
          this.spawnBurst(ev.centerX, ev.centerY, "#86EFAC", 18, "dust");
          if (Array.isArray(ev.tiles)) {
            for (const pt of ev.tiles) {
              if ((pt.x + pt.y) % 3 === 0) this.spawnBurst(pt.x, pt.y, "#A7F3D0", 4, "dust");
            }
          }
          const tileCount = Array.isArray(ev.tiles) && ev.tiles.length ? ev.tiles.length : 64;
          this.addPopup(ev.centerX, ev.centerY, `\u{1F5FA} +${tileCount}\u683C\u300C${ev.name}\u300D`, "#4ADE80", 15);
          this.addBanner(
            `\u{1F5FA} \u9886\u571F\u6269\u5EFA\u6210\u529F\uFF1A\u89E3\u9501\u300C${ev.name}\u300D`,
            "#34D399",
            `\u65B0\u589E ${tileCount} \u683C\u53EF\u5EFA\u89C4\u5212\u7528\u5730\uFF08\u7248\u56FE ${ev.unlockedSectors}/${ev.totalSectors} \u533A\uFF09`
          );
        } else if (ev.type === "synergy") {
          this.addPopup(ev.x, ev.y, ev.label, ev.color || "#34D399", 13);
        } else if (ev.type === "eventNotice") {
          this.addBanner(`\u5E02\u6C11\u8BF7\u613F\uFF1A${ev.title}`, "#38BDF8", "\u70B9\u51FB\u4EFB\u52A1\u83DC\u5355\u6279\u793A\u5E02\u6C11\u8BF7\u613F");
        } else if (ev.type === "toast") {
          this.addBanner(ev.text, ev.color || "#F8FAFC", ev.sub || "");
        }
      }
    }
    step(dt) {
      this.time += dt;
      for (const c of this.clouds) {
        c.x += c.speed * dt;
        if (c.x > 540) c.x = -60;
      }
      for (const bd of this.birds) {
        bd.phase += dt * 7.5;
        bd.x += bd.vx * dt;
        bd.y += bd.vy * dt + Math.sin(bd.phase * 0.35) * 3 * dt;
        if (bd.x > 530) {
          bd.x = -35;
          bd.y = 540 + Math.random() * 200;
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.t += dt;
        if (p.t >= p.dur) {
          this.particles.splice(i, 1);
          continue;
        }
        p.ox += p.vx * dt;
        p.oy += p.vy * dt;
        p.vy += p.g * dt;
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.t += dt;
        if (pop.t >= pop.dur) {
          this.popups.splice(i, 1);
          continue;
        }
        pop.oy += pop.vy * dt;
        pop.vy *= 0.93;
      }
      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].t += dt;
        if (this.beams[i].t >= this.beams[i].dur) this.beams.splice(i, 1);
      }
      for (let i = this.holograms.length - 1; i >= 0; i--) {
        this.holograms[i].t += dt;
        if (this.holograms[i].t >= this.holograms[i].dur) this.holograms.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        this.rings[i].t += dt;
        if (this.rings[i].t >= this.rings[i].dur) this.rings.splice(i, 1);
      }
      for (let i = this.networkPulses.length - 1; i >= 0; i--) {
        this.networkPulses[i].t += dt;
        if (this.networkPulses[i].t >= this.networkPulses[i].dur) this.networkPulses.splice(i, 1);
      }
      for (let i = this.hudFlyers.length - 1; i >= 0; i--) {
        const f = this.hudFlyers[i];
        if (f.delay > 0) {
          f.delay -= dt;
          continue;
        }
        f.t += dt;
        if (f.t >= f.dur) this.hudFlyers.splice(i, 1);
      }
      for (let i = this.banners.length - 1; i >= 0; i--) {
        const b = this.banners[i];
        b.t += dt;
        if (b.t >= b.dur) this.banners.splice(i, 1);
      }
      for (const [idx, b] of this.tileBounces.entries()) {
        b.t += dt;
        if (b.t >= b.dur) this.tileBounces.delete(idx);
      }
      if (this.portal) {
        this.portal.t += dt;
        if (this.portal.phase === "in" && this.portal.t >= this.portal.dur) {
          if (!this.portal.firedMid && typeof this.portal.onMid === "function") {
            this.portal.firedMid = true;
            this.portal.onMid();
          }
          this.portal.phase = "out";
          this.portal.t = 0;
        } else if (this.portal.phase === "out" && this.portal.t >= this.portal.dur) {
          this.portal = null;
        }
      }
    }
  };

  // src/audio.js
  var SoundEngine = class {
    constructor(platform2) {
      this.platform = platform2;
      this.ctx = null;
      this.enabled = true;
      this._roadStreak = 0;
      this._lastRoadTs = 0;
    }
    setEnabled(flag) {
      this.enabled = !!flag;
    }
    unlock() {
      if (!this.enabled) return;
      if (!this.ctx && this.platform && typeof this.platform.createAudioContext === "function") {
        this.ctx = this.platform.createAudioContext();
      }
      if (this.ctx && this.ctx.state === "suspended" && typeof this.ctx.resume === "function") {
        try {
          this.ctx.resume();
        } catch (e) {
        }
      }
    }
    _tone(freq, dur, type = "sine", vol = 0.08, delay = 0, endFreq = null) {
      if (!this.enabled) return;
      this.unlock();
      if (!this.ctx) return;
      try {
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq && endFreq > 0) {
          osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
        }
        gain.gain.setValueAtTime(1e-4, now);
        gain.gain.exponentialRampToValueAtTime(Math.max(1e-3, vol), now + 0.012);
        gain.gain.exponentialRampToValueAtTime(1e-4, now + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (e) {
      }
    }
    playClick() {
      this._tone(620, 0.05, "triangle", 0.048, 0, 780);
    }
    playError() {
      this._tone(210, 0.11, "sawtooth", 0.048, 0, 145);
    }
    playBuild(isRoad = false, networkPulse = null, soundKind = null) {
      if (isRoad) {
        const now = Date.now();
        this._roadStreak = now - this._lastRoadTs < 420 ? Math.min(7, this._roadStreak + 1) : 0;
        this._lastRoadTs = now;
        const pitch = 260 + this._roadStreak * 34;
        this._tone(pitch, 0.055, "triangle", 0.058, 0, pitch * 1.24);
        return;
      }
      this._tone(148, 0.085, "triangle", 0.082, 0, 80);
      if (networkPulse === "power" || soundKind === "power") {
        this._tone(440, 0.12, "sine", 0.065, 0.03, 880);
        this._tone(659.25, 0.16, "triangle", 0.06, 0.09, 1318.5);
      } else if (networkPulse === "water" || soundKind === "water") {
        this._tone(587.33, 0.09, "sine", 0.06, 0.03, 783.99);
        this._tone(880, 0.14, "sine", 0.06, 0.09, 1174.66);
      } else if (soundKind === "residential") {
        this._tone(523.25, 0.1, "triangle", 0.068, 0.03, 587.33);
        this._tone(659.25, 0.13, "sine", 0.06, 0.08, 783.99);
      } else if (soundKind === "commercial") {
        this._tone(659.25, 0.08, "sine", 0.06, 0.02, 783.99);
        this._tone(987.77, 0.1, "sine", 0.055, 0.06, 1174.66);
        this._tone(1318.5, 0.12, "triangle", 0.048, 0.1, 1567.98);
      } else if (soundKind === "industrial") {
        this._tone(196, 0.11, "sawtooth", 0.042, 0.02, 165);
        this._tone(392, 0.11, "triangle", 0.06, 0.07, 440);
      } else if (soundKind === "service") {
        this._tone(587.33, 0.11, "triangle", 0.065, 0.02, 587.33);
        this._tone(880, 0.16, "sine", 0.06, 0.09, 880);
      } else if (soundKind === "leisure") {
        this._tone(523.25, 0.12, "sine", 0.055, 0.02);
        this._tone(659.25, 0.13, "sine", 0.052, 0.06);
        this._tone(783.99, 0.16, "sine", 0.05, 0.1);
      } else if (soundKind === "landmark") {
        [392, 523.25, 659.25, 1046.5].forEach((n, idx) => this._tone(n, 0.22, "triangle", 0.065, idx * 0.055));
      } else {
        this._tone(523.25, 0.11, "sine", 0.07, 0.04, 659.25);
        this._tone(783.99, 0.13, "triangle", 0.05, 0.09, 1046.5);
      }
    }
    playDiscovery() {
      [523.25, 659.25, 783.99, 1174.66].forEach((n, i) => this._tone(n, 0.16, "sine", 0.065, i * 0.065));
    }
    playFestival() {
      [587.33, 739.99, 880, 1174.66, 1479.98].forEach((n, i) => this._tone(n, 0.19, "triangle", 0.07, i * 0.06));
    }
    playBulldoze() {
      this._tone(150, 0.14, "sawtooth", 0.06, 0, 62);
      this._tone(110, 0.12, "triangle", 0.05, 0.03, 52);
    }
    playUpgrade() {
      this._tone(523.25, 0.1, "triangle", 0.07, 0);
      this._tone(659.25, 0.1, "triangle", 0.07, 0.07);
      this._tone(783.99, 0.16, "sine", 0.08, 0.14);
    }
    playCoin() {
      this._tone(987.77, 0.07, "sine", 0.05, 0);
      this._tone(1318.5, 0.12, "sine", 0.05, 0.05);
    }
    playStepComplete() {
      this._tone(587.33, 0.09, "triangle", 0.065, 0);
      this._tone(880, 0.14, "sine", 0.07, 0.07);
    }
    playPortal() {
      this._tone(392, 0.22, "sine", 0.06, 0, 784);
      this._tone(523.25, 0.24, "triangle", 0.055, 0.06, 1046.5);
    }
    playFanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => this._tone(n, 0.2, "triangle", 0.08, i * 0.085));
    }
    playExpand() {
      this._tone(130.81, 0.14, "triangle", 0.085, 0, 98);
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
        this._tone(n, 0.2, "triangle", 0.072, 0.04 + i * 0.06);
      });
    }
    handleEvents(events) {
      if (!events || !events.length) return;
      let built = false;
      let upgraded = false;
      let bulldozed = false;
      let coin = false;
      let fanfare = false;
      for (const ev of events) {
        if (ev.type === "build" && !built) {
          this.playBuild(ev.isRoad, ev.networkPulse, ev.soundKind);
          built = true;
        } else if (ev.type === "bulldoze" && !bulldozed) {
          this.playBulldoze();
          bulldozed = true;
        } else if (ev.type === "upgrade" && !upgraded) {
          this.playUpgrade();
          upgraded = true;
        } else if (ev.type === "dayTick" && ev.net > 0 && !coin) {
          this.playCoin();
          coin = true;
        } else if (ev.type === "discovery") {
          this.playDiscovery();
        } else if (ev.type === "festival") {
          this.playFestival();
        } else if (ev.type === "expandLand") {
          this.playExpand();
        } else if ((ev.type === "tierUp" || ev.type === "questClaim") && !fanfare) {
          this.playFanfare();
          fanfare = true;
        } else if (ev.type === "eventNotice") {
          this._tone(660, 0.12, "sine", 0.06, 0);
          this._tone(880, 0.16, "sine", 0.06, 0.11);
        }
      }
    }
  };

  // src/sprite-manifest.js
  var SPRITE_MANIFEST = {
    "sheets": {
      "buildings": "assets/buildings-atlas.png",
      "ui": "assets/ui-atlas.png",
      "intro": "assets/intro-diorama.jpg",
      "portal": "assets/portal-skyline.jpg"
    },
    "illustrations": {
      "intro": {
        "w": 626,
        "h": 420
      },
      "portal": {
        "w": 520,
        "h": 520
      }
    },
    "sprites": {
      "commercial_3": {
        "sheet": "buildings",
        "x": 4,
        "y": 4,
        "w": 211,
        "h": 280,
        "anchorX": 0.498,
        "anchorY": 0.96,
        "tileSpan": 1.36
      },
      "tower": {
        "sheet": "buildings",
        "x": 219,
        "y": 4,
        "w": 196,
        "h": 241,
        "anchorX": 0.501,
        "anchorY": 0.96,
        "tileSpan": 1.28
      },
      "grand_hotel": {
        "sheet": "buildings",
        "x": 419,
        "y": 4,
        "w": 202,
        "h": 214,
        "anchorX": 0.5,
        "anchorY": 0.96,
        "tileSpan": 1.3
      },
      "commercial_2": {
        "sheet": "buildings",
        "x": 625,
        "y": 4,
        "w": 184,
        "h": 211,
        "anchorX": 0.5,
        "anchorY": 0.96,
        "tileSpan": 1.22
      },
      "residential_3": {
        "sheet": "buildings",
        "x": 813,
        "y": 4,
        "w": 188,
        "h": 204,
        "anchorX": 0.497,
        "anchorY": 0.96,
        "tileSpan": 1.24
      },
      "power_plant": {
        "sheet": "buildings",
        "x": 4,
        "y": 288,
        "w": 196,
        "h": 203,
        "anchorX": 0.5,
        "anchorY": 0.96,
        "tileSpan": 1.28
      },
      "wind_turbine": {
        "sheet": "buildings",
        "x": 204,
        "y": 288,
        "w": 172,
        "h": 186,
        "anchorX": 0.499,
        "anchorY": 0.96,
        "tileSpan": 1.16
      },
      "city_hall_3": {
        "sheet": "buildings",
        "x": 380,
        "y": 288,
        "w": 212,
        "h": 186,
        "anchorX": 0.499,
        "anchorY": 0.96,
        "tileSpan": 1.36
      },
      "substation": {
        "sheet": "buildings",
        "x": 596,
        "y": 288,
        "w": 188,
        "h": 182,
        "anchorX": 0.499,
        "anchorY": 0.96,
        "tileSpan": 1.24
      },
      "city_hall": {
        "sheet": "buildings",
        "x": 788,
        "y": 288,
        "w": 196,
        "h": 180,
        "anchorX": 0.505,
        "anchorY": 0.96,
        "tileSpan": 1.28
      },
      "water_tower": {
        "sheet": "buildings",
        "x": 4,
        "y": 495,
        "w": 172,
        "h": 180,
        "anchorX": 0.505,
        "anchorY": 0.96,
        "tileSpan": 1.16
      },
      "hospital": {
        "sheet": "buildings",
        "x": 180,
        "y": 495,
        "w": 196,
        "h": 175,
        "anchorX": 0.505,
        "anchorY": 0.96,
        "tileSpan": 1.28
      },
      "stadium": {
        "sheet": "buildings",
        "x": 380,
        "y": 495,
        "w": 216,
        "h": 172,
        "anchorX": 0.499,
        "anchorY": 0.96,
        "tileSpan": 1.42
      },
      "fire_station": {
        "sheet": "buildings",
        "x": 600,
        "y": 495,
        "w": 184,
        "h": 167,
        "anchorX": 0.503,
        "anchorY": 0.96,
        "tileSpan": 1.22
      },
      "police_station": {
        "sheet": "buildings",
        "x": 788,
        "y": 495,
        "w": 184,
        "h": 167,
        "anchorX": 0.5,
        "anchorY": 0.96,
        "tileSpan": 1.22
      },
      "university": {
        "sheet": "buildings",
        "x": 4,
        "y": 679,
        "w": 204,
        "h": 166,
        "anchorX": 0.505,
        "anchorY": 0.96,
        "tileSpan": 1.32
      },
      "park": {
        "sheet": "buildings",
        "x": 212,
        "y": 679,
        "w": 188,
        "h": 163,
        "anchorX": 0.503,
        "anchorY": 0.96,
        "tileSpan": 1.26
      },
      "central_park": {
        "sheet": "buildings",
        "x": 404,
        "y": 679,
        "w": 196,
        "h": 163,
        "anchorX": 0.499,
        "anchorY": 0.96,
        "tileSpan": 1.3
      },
      "city_hall_2": {
        "sheet": "buildings",
        "x": 604,
        "y": 679,
        "w": 202,
        "h": 163,
        "anchorX": 0.504,
        "anchorY": 0.96,
        "tileSpan": 1.32
      },
      "residential_2": {
        "sheet": "buildings",
        "x": 810,
        "y": 679,
        "w": 180,
        "h": 160,
        "anchorX": 0.5,
        "anchorY": 0.96,
        "tileSpan": 1.2
      },
      "plaza": {
        "sheet": "buildings",
        "x": 4,
        "y": 849,
        "w": 192,
        "h": 159,
        "anchorX": 0.501,
        "anchorY": 0.96,
        "tileSpan": 1.26
      },
      "water_plant": {
        "sheet": "buildings",
        "x": 200,
        "y": 849,
        "w": 204,
        "h": 159,
        "anchorX": 0.5,
        "anchorY": 0.96,
        "tileSpan": 1.32
      },
      "villa": {
        "sheet": "buildings",
        "x": 408,
        "y": 849,
        "w": 184,
        "h": 158,
        "anchorX": 0.504,
        "anchorY": 0.96,
        "tileSpan": 1.22
      },
      "water_park": {
        "sheet": "buildings",
        "x": 596,
        "y": 849,
        "w": 204,
        "h": 154,
        "anchorX": 0.499,
        "anchorY": 0.96,
        "tileSpan": 1.34
      },
      "commercial_1": {
        "sheet": "buildings",
        "x": 804,
        "y": 849,
        "w": 176,
        "h": 150,
        "anchorX": 0.498,
        "anchorY": 0.96,
        "tileSpan": 1.18
      },
      "aquarium": {
        "sheet": "buildings",
        "x": 4,
        "y": 1012,
        "w": 204,
        "h": 147,
        "anchorX": 0.504,
        "anchorY": 0.96,
        "tileSpan": 1.32
      },
      "water_pump": {
        "sheet": "buildings",
        "x": 212,
        "y": 1012,
        "w": 196,
        "h": 146,
        "anchorX": 0.513,
        "anchorY": 0.96,
        "tileSpan": 1.28
      },
      "industrial_2": {
        "sheet": "buildings",
        "x": 412,
        "y": 1012,
        "w": 190,
        "h": 146,
        "anchorX": 0.503,
        "anchorY": 0.96,
        "tileSpan": 1.26
      },
      "bus_stop": {
        "sheet": "buildings",
        "x": 606,
        "y": 1012,
        "w": 176,
        "h": 141,
        "anchorX": 0.5,
        "anchorY": 0.96,
        "tileSpan": 1.16
      },
      "residential_1": {
        "sheet": "buildings",
        "x": 786,
        "y": 1012,
        "w": 176,
        "h": 140,
        "anchorX": 0.503,
        "anchorY": 0.96,
        "tileSpan": 1.18
      },
      "school": {
        "sheet": "buildings",
        "x": 4,
        "y": 1163,
        "w": 186,
        "h": 139,
        "anchorX": 0.499,
        "anchorY": 0.96,
        "tileSpan": 1.22
      },
      "fusion_dome": {
        "sheet": "buildings",
        "x": 194,
        "y": 1163,
        "w": 204,
        "h": 138,
        "anchorX": 0.503,
        "anchorY": 0.96,
        "tileSpan": 1.32
      },
      "industrial_1": {
        "sheet": "buildings",
        "x": 402,
        "y": 1163,
        "w": 186,
        "h": 137,
        "anchorX": 0.499,
        "anchorY": 0.96,
        "tileSpan": 1.24
      },
      "industrial_tech": {
        "sheet": "buildings",
        "x": 592,
        "y": 1163,
        "w": 198,
        "h": 136,
        "anchorX": 0.499,
        "anchorY": 0.96,
        "tileSpan": 1.3
      },
      "sports_arena": {
        "sheet": "buildings",
        "x": 794,
        "y": 1163,
        "w": 202,
        "h": 135,
        "anchorX": 0.498,
        "anchorY": 0.96,
        "tileSpan": 1.32
      },
      "solar_plant": {
        "sheet": "buildings",
        "x": 4,
        "y": 1306,
        "w": 180,
        "h": 122,
        "anchorX": 0.504,
        "anchorY": 0.96,
        "tileSpan": 1.2
      },
      "adv_secretary": {
        "sheet": "ui",
        "x": 4,
        "y": 4,
        "w": 142,
        "h": 210,
        "anchorX": 0.506,
        "anchorY": 1,
        "tileSpan": 1.2
      },
      "adv_power": {
        "sheet": "ui",
        "x": 150,
        "y": 4,
        "w": 143,
        "h": 210,
        "anchorX": 0.498,
        "anchorY": 1,
        "tileSpan": 1.2
      },
      "adv_water": {
        "sheet": "ui",
        "x": 297,
        "y": 4,
        "w": 176,
        "h": 191,
        "anchorX": 0.499,
        "anchorY": 1,
        "tileSpan": 1.2
      },
      "adv_foreman": {
        "sheet": "ui",
        "x": 477,
        "y": 4,
        "w": 176,
        "h": 185,
        "anchorX": 0.498,
        "anchorY": 1,
        "tileSpan": 1.2
      },
      "tree_autumn": {
        "sheet": "ui",
        "x": 4,
        "y": 218,
        "w": 136,
        "h": 155,
        "anchorX": 0.518,
        "anchorY": 0.96,
        "tileSpan": 0.92
      },
      "tree_pine": {
        "sheet": "ui",
        "x": 144,
        "y": 218,
        "w": 140,
        "h": 136,
        "anchorX": 0.508,
        "anchorY": 0.96,
        "tileSpan": 0.9
      },
      "icon_house": {
        "sheet": "ui",
        "x": 288,
        "y": 218,
        "w": 128,
        "h": 121,
        "anchorX": 0.498,
        "anchorY": 0.96,
        "tileSpan": 1.2
      },
      "icon_road": {
        "sheet": "ui",
        "x": 420,
        "y": 218,
        "w": 128,
        "h": 89,
        "anchorX": 0.504,
        "anchorY": 0.96,
        "tileSpan": 1.2
      }
    }
  };

  // src/assets.js
  var AssetStore = class {
    constructor(platform2) {
      this.platform = platform2;
      this.images = {};
      this.ready = {};
      this.tintedSheets = {};
      this.loadedCount = 0;
      this.totalCount = Object.keys(SPRITE_MANIFEST.sheets).length;
    }
    loadAll() {
      for (const [key, relPath] of Object.entries(SPRITE_MANIFEST.sheets)) {
        this._loadOne(key, relPath);
      }
    }
    _loadOne(key, relPath) {
      try {
        let img = null;
        if (this.platform && typeof this.platform.createImage === "function") {
          img = this.platform.createImage();
        } else if (typeof wx !== "undefined" && typeof wx.createImage === "function") {
          img = wx.createImage();
        } else if (typeof Image !== "undefined") {
          img = new Image();
        }
        if (!img) return;
        this.images[key] = img;
        img.onload = () => {
          this.ready[key] = true;
          this.loadedCount += 1;
        };
        img.onerror = () => {
          this.ready[key] = false;
        };
        img.src = `./${relPath}`;
      } catch (e) {
        this.ready[key] = false;
      }
    }
    getSheet(key) {
      return this.ready[key] ? this.images[key] : null;
    }
    // 为暮光/夜景一次性预生成剪影着色离屏图集（彻底杜绝主画布 source-atop 矩形暗块伪影！）
    getTintedSheet(key, tintColor = "#0C1A38") {
      const cacheKey = `${key}:${tintColor}`;
      if (cacheKey in this.tintedSheets) return this.tintedSheets[cacheKey];
      const img = this.getSheet(key);
      if (!img) return null;
      try {
        let c = null;
        if (typeof document !== "undefined" && typeof document.createElement === "function") {
          c = document.createElement("canvas");
        } else if (typeof wx !== "undefined" && typeof wx.createCanvas === "function") {
          c = wx.createCanvas();
        }
        if (!c) {
          this.tintedSheets[cacheKey] = null;
          return null;
        }
        const w = img.naturalWidth || img.width || 0;
        const h = img.naturalHeight || img.height || 0;
        if (!w || !h) return null;
        c.width = w;
        c.height = h;
        const g = c.getContext("2d");
        if (!g) return null;
        g.clearRect(0, 0, w, h);
        g.drawImage(img, 0, 0);
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = tintColor;
        g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = "source-over";
        this.tintedSheets[cacheKey] = c;
        return c;
      } catch (e) {
        this.tintedSheets[cacheKey] = null;
        return null;
      }
    }
    getSprite(spriteKey) {
      const meta = SPRITE_MANIFEST.sprites[spriteKey];
      if (!meta) return null;
      const img = this.getSheet(meta.sheet);
      if (!img) return null;
      return { img, ...meta };
    }
    isAllReady() {
      return this.loadedCount >= this.totalCount;
    }
  };
  function resolveBuildingSpriteKey(b) {
    if (!b) return null;
    const id = b.id;
    const lv = b.level || 1;
    if (id === "residential") return lv >= 3 ? "residential_3" : lv === 2 ? "residential_2" : "residential_1";
    if (id === "commercial") return lv >= 3 ? "commercial_3" : lv === 2 ? "commercial_2" : "commercial_1";
    if (id === "industrial") {
      if (b.cleanTech || lv >= 3) return SPRITE_MANIFEST.sprites.industrial_tech ? "industrial_tech" : "industrial_1";
      if (lv === 2) return SPRITE_MANIFEST.sprites.industrial_2 ? "industrial_2" : "industrial_1";
      return "industrial_1";
    }
    if (id === "city_hall") {
      if (lv >= 3 && SPRITE_MANIFEST.sprites.city_hall_3) return "city_hall_3";
      if (lv === 2 && SPRITE_MANIFEST.sprites.city_hall_2) return "city_hall_2";
      return "city_hall";
    }
    if (SPRITE_MANIFEST.sprites[id]) return id;
    return null;
  }

  // src/renderer.js
  var FONT = "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif";
  var NO_START_PUNCT = /* @__PURE__ */ new Set(["%", "\uFF05", "\u3001", "\uFF0C", "\u3002", "\uFF01", "\uFF1F", "\uFF1A", "\uFF1B", "\uFF09", "\u300D", "\u300F", "\u300B", ".", ",", "!"]);
  function wrapLines(ctx, text, maxW, maxLines = 4) {
    const s = String(text || "");
    const tokens = [];
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === "\n") {
        tokens.push("\n");
        continue;
      }
      if (/[A-Za-z0-9.+\-]/.test(ch)) {
        let run = ch;
        while (i + 1 < s.length && /[A-Za-z0-9.%+\-]/.test(s[i + 1])) {
          run += s[++i];
        }
        tokens.push(run);
      } else if (NO_START_PUNCT.has(ch) && tokens.length > 0 && tokens[tokens.length - 1] !== "\n") {
        tokens[tokens.length - 1] += ch;
      } else {
        tokens.push(ch);
      }
    }
    const lines = [];
    let cur = "";
    for (const tok of tokens) {
      if (tok === "\n") {
        lines.push(cur);
        cur = "";
        if (lines.length >= maxLines) break;
        continue;
      }
      const next = cur + tok;
      if (ctx.measureText(next).width > maxW && cur.length > 0) {
        lines.push(cur);
        cur = tok.trimStart();
        if (lines.length >= maxLines) break;
      } else {
        cur = next;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }
  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
  function isoDiamond(ctx, cx, cy, tw, th) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - th);
    ctx.lineTo(cx + tw, cy);
    ctx.lineTo(cx, cy + th);
    ctx.lineTo(cx - tw, cy);
    ctx.closePath();
  }
  function isoBox(ctx, cx, cy, tw, th, h, topCol, leftCol, rightCol, strokeCol = null) {
    ctx.beginPath();
    ctx.moveTo(cx - tw, cy);
    ctx.lineTo(cx, cy + th);
    ctx.lineTo(cx, cy + th - h);
    ctx.lineTo(cx - tw, cy - h);
    ctx.closePath();
    ctx.fillStyle = leftCol;
    ctx.fill();
    if (strokeCol) {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx + tw, cy);
    ctx.lineTo(cx, cy + th);
    ctx.lineTo(cx, cy + th - h);
    ctx.lineTo(cx + tw, cy - h);
    ctx.closePath();
    ctx.fillStyle = rightCol;
    ctx.fill();
    if (strokeCol) {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx, cy - th - h);
    ctx.lineTo(cx + tw, cy - h);
    ctx.lineTo(cx, cy + th - h);
    ctx.lineTo(cx - tw, cy - h);
    ctx.closePath();
    ctx.fillStyle = topCol;
    ctx.fill();
    if (strokeCol) {
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }
  function posMod(v, m) {
    return (v % m + m) % m;
  }
  function parseHexColor(hex, fallback = 0) {
    if (typeof hex !== "string") return fallback;
    const s = hex.trim();
    if (s.length === 7 && s[0] === "#") {
      const n = parseInt(s.slice(1), 16);
      return Number.isNaN(n) ? fallback : n;
    }
    if (s.length === 4 && s[0] === "#") {
      const r = parseInt(s[1] + s[1], 16);
      const g = parseInt(s[2] + s[2], 16);
      const b = parseInt(s[3] + s[3], 16);
      return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? fallback : r << 16 | g << 8 | b;
    }
    const m = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(s);
    if (m) {
      const r = Math.max(0, Math.min(255, Number(m[1])));
      const g = Math.max(0, Math.min(255, Number(m[2])));
      const b = Math.max(0, Math.min(255, Number(m[3])));
      return r << 16 | g << 8 | b;
    }
    return fallback;
  }
  function lerpColor(hexA, hexB, t) {
    const k = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
    const a = parseHexColor(hexA, 0);
    const b = parseHexColor(hexB, a);
    const r = Math.round((a >> 16 & 255) + ((b >> 16 & 255) - (a >> 16 & 255)) * k);
    const g = Math.round((a >> 8 & 255) + ((b >> 8 & 255) - (a >> 8 & 255)) * k);
    const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * k);
    return `rgb(${r},${g},${bl})`;
  }
  var SCENIC_TREES = [
    [-3.8, -1.2, "pine", 1.15],
    [-3.2, 4.5, "pine", 1.05],
    [-3.6, 12, "gold", 1.1],
    [-3.4, 20, "pine", 1.1],
    [-3.2, 28, "gold", 1.05],
    [-3.4, 36, "pine", 1.08],
    [-3, 44, "gold", 1],
    [2, -2.4, "pine", 1.1],
    [8.5, -2.2, "gold", 1.05],
    [15, -2.3, "pine", 1.12],
    [22.5, -2, "pine", 1.08],
    [30, -2.2, "gold", 1.06],
    [37.5, -2.1, "pine", 1.1],
    [44, -2, "pine", 1.05],
    [49.2, 1.5, "pine", 1.08],
    [49.5, 8, "gold", 1.05],
    [49.2, 15, "pine", 1.06]
  ];
  var Renderer = class {
    constructor(assets = null) {
      this.assets = assets;
      this.W = LOGICAL_W;
      this.H = 844;
      this.isLandscape = false;
      this.buttons = [];
      this._uiRects = {};
      this._confirmBtnRect = null;
      this.minimapRect = null;
      this._minimapCanvas = null;
      this._minimapDirtyTs = -1;
      this._waterMetaCache = /* @__PURE__ */ new Map();
    }
    setViewportSize(W, H, isLandscape) {
      this.W = Math.max(480, W || LOGICAL_W);
      this.H = Math.max(460, H || 844);
      this.isLandscape = !!isLandscape;
    }
    _addBtn(x, y, w, h, label, onClick, disabled = false, extra = null) {
      this.buttons.push({ x, y, w, h, label, onClick, disabled, ...extra || {} });
    }
    // ============ 等距坐标投影与视口菱形裁剪 ============
    getViewport(H, W = this.W) {
      return {
        cx: (W || LOGICAL_W) * 0.5,
        cy: H * (this.isLandscape ? 0.46 : 0.45)
      };
    }
    gridToScreen(gx, gy, cam, H, W = this.W) {
      const vp = this.getViewport(H, W);
      const tw = ISO_TW * cam.zoom;
      const th = ISO_TH * cam.zoom;
      const sx = vp.cx + (gx - gy) * tw + cam.panX;
      const sy = vp.cy + (gx + gy - (MAX_GRID_SIZE - 1)) * th + cam.panY;
      return [sx, sy];
    }
    screenToGridFloat(px, py, cam, H, W = this.W) {
      const vp = this.getViewport(H, W);
      const tw = ISO_TW * cam.zoom;
      const th = ISO_TH * cam.zoom;
      const dx = (px - vp.cx - cam.panX) / tw;
      const dy = (py - vp.cy - cam.panY) / th + (MAX_GRID_SIZE - 1);
      return {
        x: (dx + dy) * 0.5,
        y: (dy - dx) * 0.5
      };
    }
    screenToGrid(px, py, cam, H, W = this.W) {
      const f = this.screenToGridFloat(px, py, cam, H, W);
      const gx = Math.round(f.x);
      const gy = Math.round(f.y);
      if (gx < 0 || gy < 0 || gx >= MAX_GRID_SIZE || gy >= MAX_GRID_SIZE) return null;
      return { x: gx, y: gy };
    }
    _getVisibleGridRange(cam, H, W = this.W, margin = 3) {
      const corners = [
        this.screenToGridFloat(-60, -90, cam, H, W),
        this.screenToGridFloat(W + 60, -90, cam, H, W),
        this.screenToGridFloat(-60, H + 140, cam, H, W),
        this.screenToGridFloat(W + 60, H + 140, cam, H, W)
      ];
      let minGx = MAX_GRID_SIZE - 1;
      let maxGx = 0;
      let minGy = MAX_GRID_SIZE - 1;
      let maxGy = 0;
      for (const c of corners) {
        if (c.x < minGx) minGx = c.x;
        if (c.x > maxGx) maxGx = c.x;
        if (c.y < minGy) minGy = c.y;
        if (c.y > maxGy) maxGy = c.y;
      }
      return {
        minGx: Math.max(0, Math.floor(minGx) - margin),
        maxGx: Math.min(MAX_GRID_SIZE - 1, Math.ceil(maxGx) + margin),
        minGy: Math.max(0, Math.floor(minGy) - margin),
        maxGy: Math.min(MAX_GRID_SIZE - 1, Math.ceil(maxGy) + margin)
      };
    }
    // ============ 主渲染入口（自适应宽屏天际线 HUD 与移动端竖屏 HUD） ============
    render(ctx, game2, H, W = game2.W || LOGICAL_W) {
      this.setViewportSize(W, H, game2.isLandscape);
      this.buttons = [];
      this._uiRects = {};
      this._confirmBtnRect = null;
      this.minimapRect = null;
      ctx.textBaseline = "middle";
      if (game2.screen === "home") {
        this._renderHome(ctx, game2, H);
        return;
      }
      const bpMode = game2.getActiveBlueprintMode();
      this._renderCityScene(ctx, game2, H, bpMode);
      if (!game2.overlay && !game2.guideline.isIntro) {
        this._renderHudFlyers(ctx, game2.vfx);
      }
      if (game2.isLandscape) {
        if (!game2.guideline.isIntro) {
          this._renderLandscapeTopAndMinimap(ctx, game2, H, bpMode);
          if (game2.infoPanelOpen || game2.overlayMode !== "normal") {
            this._renderInfoViewPanel(ctx, game2, H);
          }
          if (game2.visitingShowcase) {
            this._renderShowcaseControls(ctx, game2, H);
          } else {
            this._renderLandscapeBottomBar(ctx, game2, H);
            if (game2.selectedExpansion && !game2.overlay) {
              this._renderExpansionConfirmCard(ctx, game2, H);
            } else if (game2.buildPanel === "expand") {
              this._renderLandscapeExpansionDrawer(ctx, game2, H);
            } else if (game2.buildPanel && game2.buildPanel !== "bulldoze" && game2.buildPanel !== "services_menu") {
              this._renderLandscapeBuildDrawer(ctx, game2, H);
            } else if (game2.selectedTile && !game2.overlay) {
              this._renderFloatingInspector(ctx, game2, H);
            }
            if (game2.guideline.active) {
              this._renderGuideline(ctx, game2, H);
            }
          }
        } else {
          this._renderChapterIntro(ctx, game2, H);
        }
      } else {
        if (!game2.guideline.isIntro) {
          this._renderTopHUD(ctx, game2, bpMode);
        }
        if (game2.visitingShowcase) {
          this._renderShowcaseControls(ctx, game2, H);
        } else if (!game2.guideline.isIntro) {
          if (game2.buildPanel === "services_menu") {
            this._renderBottomFloatingUI(ctx, game2, H);
            this._renderServicesPopover(ctx, game2, H);
          } else if (game2.buildPanel === "expand") {
            this._renderLandExpansionUI(ctx, game2, H);
          } else if (game2.selectedExpansion && !game2.overlay) {
            this._renderExpansionConfirmCard(ctx, game2, H);
          } else if (game2.buildPanel === "bulldoze") {
            this._renderModeCloseBar(ctx, game2, H);
          } else if (game2.buildPanel) {
            this._renderBlueprintTray(ctx, game2, H);
          } else if (game2.selectedTile && !game2.overlay) {
            this._renderFloatingInspector(ctx, game2, H);
          } else {
            this._renderBottomFloatingUI(ctx, game2, H);
          }
          if (game2.guideline.active) {
            this._renderGuideline(ctx, game2, H);
          }
        } else {
          this._renderChapterIntro(ctx, game2, H);
        }
      }
      this._renderBanners(ctx, game2);
      if (game2.overlay === "visit_confirm") this._renderVisitConfirmModal(ctx, game2, H);
      else if (game2.overlay === "policy") this._renderPolicyModal(ctx, game2, H);
      else if (game2.overlay === "quests") this._renderQuestsModal(ctx, game2, H);
      else if (game2.overlay === "rules") this._renderRulesModal(ctx, game2, H);
      else if (game2.overlay === "almanac") this._renderAlmanacModal(ctx, game2, H);
      else if (game2.overlay === "event" && game2.engine.pendingEvent) this._renderEventModal(ctx, game2, H);
      else if (game2.overlay === "menu") this._renderMenuModal(ctx, game2, H);
      if (game2.vfx.portal) {
        this._renderPortalWipe(ctx, game2.vfx.portal, H, game2.vfx.time);
      }
    }
    // ============ 1. 城市主地图（油画感无网格阳光草坪 + 高速立交 + 黄金海湾 + 2.5D 高清精灵） ============
    _renderCityScene(ctx, game2, H, bpMode) {
      var _a;
      const W = this.W;
      const eng = game2.activeEngine;
      const t = game2.vfx.time;
      const night = eng.getNightFactor();
      const cam = game2.camera;
      const isBlueprint = bpMode === "power" || bpMode === "water" || bpMode === "zone";
      const isUnderground = bpMode === "underground";
      const isOverlay = bpMode !== "normal";
      const isMacroLOD = cam.zoom < 0.46;
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      if (isUnderground) {
        bg.addColorStop(0, "#3D352C");
        bg.addColorStop(0.55, "#4A4035");
        bg.addColorStop(1, "#2D2721");
      } else if (isBlueprint) {
        bg.addColorStop(0, "#AFC8E8");
        bg.addColorStop(0.55, "#C4DAFA");
        bg.addColorStop(1, "#9EBCE0");
      } else if (isOverlay) {
        bg.addColorStop(0, "#1B2838");
        bg.addColorStop(1, "#0F172A");
      } else {
        bg.addColorStop(0, lerpColor("#5B9734", "#162830", night));
        bg.addColorStop(0.52, lerpColor("#6CA93E", "#1A3038", night));
        bg.addColorStop(1, lerpColor("#528B32", "#10212C", night));
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      const tw = ISO_TW * cam.zoom;
      const th = ISO_TH * cam.zoom;
      this._drawSurroundingWorld(ctx, eng, cam, H, night, t, isBlueprint, isOverlay, isMacroLOD);
      this._drawHighwayVehicles(ctx, eng, cam, H, night, isMacroLOD, isBlueprint || isUnderground);
      const vis = this._getVisibleGridRange(cam, H, W, 3);
      const minS = vis.minGx + vis.minGy;
      const maxS = vis.maxGx + vis.maxGy;
      const guideTargets = !game2.visitingShowcase && game2.guideline.active && !game2.guideline.isIntro ? game2.guideline.getTargetTiles(eng) : [];
      const guideSet = new Set(guideTargets.map((p) => `${p.x},${p.y}`));
      const waterMeta = this._getWaterMeta(eng);
      for (let s = minS; s <= maxS; s++) {
        const gxStart = Math.max(vis.minGx, s - vis.maxGy);
        const gxEnd = Math.min(vis.maxGx, s - vis.minGy);
        for (let gx = gxStart; gx <= gxEnd; gx++) {
          const gy = s - gx;
          const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
          if (sx < -tw * 2.4 || sx > W + tw * 2.4 || sy < -th * 4 || sy > H + th * 5) continue;
          const tile = eng.tileAt(gx, gy);
          this._drawTerrainTile(ctx, sx, sy, tw, th, tile, night, t, bpMode, isMacroLOD, waterMeta[tile.idx]);
          if (!tile.unlocked && tile.terrain !== "water") {
            isoDiamond(ctx, sx, sy, tw + 0.5, th + 0.5);
            ctx.fillStyle = isUnderground ? "rgba(20, 18, 16, 0.36)" : isBlueprint ? "rgba(148, 179, 214, 0.34)" : isOverlay ? "rgba(15, 23, 42, 0.52)" : night > 0.4 ? "rgba(15, 23, 42, 0.34)" : "rgba(226, 245, 255, 0.22)";
            ctx.fill();
          }
          if (tile.unlocked && bpMode !== "normal" && (tile.terrain !== "water" || bpMode === "transit" || bpMode === "underground")) {
            this._drawOverlayTint(ctx, sx, sy, tw, th, tile, eng, bpMode);
          }
          const isSelected = !game2.visitingShowcase && game2.selectedTile && game2.selectedTile.x === gx && game2.selectedTile.y === gy;
          const isHover = !game2.visitingShowcase && game2.hoverTile && game2.hoverTile.x === gx && game2.hoverTile.y === gy;
          if (isSelected) {
            isoDiamond(ctx, sx, sy, tw * 0.98, th * 0.98);
            ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
            ctx.fill();
            ctx.strokeStyle = "#38BDF8";
            ctx.lineWidth = 2.2;
            ctx.stroke();
          } else if (isHover && (game2.buildPanel === "bulldoze" || game2.tool === "bulldoze")) {
            isoDiamond(ctx, sx, sy, tw * 0.96, th * 0.96);
            ctx.fillStyle = "rgba(239, 68, 68, 0.36)";
            ctx.fill();
            ctx.strokeStyle = "#EF4444";
            ctx.lineWidth = 2;
            ctx.stroke();
          } else if (isHover && tile.unlocked && !game2.pendingRoad && !game2.pendingPlacement) {
            const isNetTool = game2.isRoadDrawingTool();
            const hDef = isNetTool ? FACILITY_MAP[game2.selectedFacility] : null;
            const hLift = isNetTool && (hDef == null ? void 0 : hDef.supportsElevation) && (game2.networkElevation || 0) > 0 ? 12 * cam.zoom : 0;
            isoDiamond(ctx, sx, sy - hLift, tw * 0.96, th * 0.96);
            ctx.fillStyle = isNetTool ? "rgba(56, 189, 248, 0.22)" : "rgba(255, 255, 255, 0.14)";
            ctx.fill();
            ctx.strokeStyle = isNetTool ? "#38BDF8" : "rgba(224, 242, 254, 0.72)";
            ctx.lineWidth = isNetTool ? 1.8 : 1.3;
            ctx.stroke();
          }
          if (tile.unlocked && guideSet.has(`${gx},${gy}`) && !tile.building && (game2.buildPanel === "road" || ((_a = game2.guideline.currentStep) == null ? void 0 : _a.id) !== "road")) {
            const pulse = 0.55 + 0.45 * Math.sin(t * 5.2);
            isoDiamond(ctx, sx, sy, tw * 0.96, th * 0.96);
            ctx.fillStyle = `rgba(250, 204, 21, ${0.12 + pulse * 0.12})`;
            ctx.fill();
            ctx.save();
            ctx.setLineDash([5, 4]);
            ctx.strokeStyle = `rgba(254, 240, 138, ${0.76 + pulse * 0.24})`;
            ctx.lineWidth = 2.1;
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      if (!game2.visitingShowcase) {
        this._drawExpansionParcels(ctx, game2, eng, cam, H, t, false);
      }
      this._drawMunicipalBorder(ctx, eng, cam, H, isBlueprint, vis);
      for (let s = minS; s <= maxS; s++) {
        const gxStart = Math.max(vis.minGx, s - vis.maxGy);
        const gxEnd = Math.min(vis.maxGx, s - vis.minGy);
        for (let gx = gxStart; gx <= gxEnd; gx++) {
          const gy = s - gx;
          const tile = eng.tileAt(gx, gy);
          const candidates = [tile.building, tile.trackOverlay];
          for (const obj of candidates) {
            if (!obj) continue;
            const def = FACILITY_MAP[obj.id];
            if ((def == null ? void 0 : def.isTrack) && (obj.elevation || 0) < 0) {
              const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
              this._drawTrack(ctx, sx, sy, tw, th, obj, def, tile.terrain === "water", night, isBlueprint || isUnderground, bpMode, gx, gy, isMacroLOD);
            }
          }
        }
      }
      this._drawUndergroundTrains(ctx, eng, cam, H, night, bpMode, isMacroLOD);
      for (let s = minS; s <= maxS; s++) {
        const gxStart = Math.max(vis.minGx, s - vis.maxGy);
        const gxEnd = Math.min(vis.maxGx, s - vis.minGy);
        for (let gx = gxStart; gx <= gxEnd; gx++) {
          const gy = s - gx;
          const tile = eng.tileAt(gx, gy);
          const b = tile.building;
          const ov = tile.trackOverlay;
          const bDef = b ? FACILITY_MAP[b.id] : null;
          const oDef = ov ? FACILITY_MAP[ov.id] : null;
          const drawGroundRoad = !!((bDef == null ? void 0 : bDef.isRoad) && (b.elevation || 0) === 0);
          const drawGroundTrack = !!((bDef == null ? void 0 : bDef.isTrack) && (b.elevation || 0) === 0);
          const drawGroundOverlay = !!((oDef == null ? void 0 : oDef.isTrack) && (ov.elevation || 0) === 0);
          if (!drawGroundRoad && !drawGroundTrack && !drawGroundOverlay) continue;
          const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
          if (sx < -tw * 2.5 || sx > W + tw * 2.5 || sy < -th * 4 || sy > H + th * 5) continue;
          if (drawGroundRoad) {
            this._drawRoad(
              ctx,
              sx,
              sy,
              tw,
              th,
              b.roadMask || 0,
              b.id,
              night,
              isBlueprint,
              tile.terrain === "water" || !!b.isBridge,
              b.elevation || 0,
              isMacroLOD
            );
            if (drawGroundOverlay) {
              this._drawLevelCrossing(ctx, sx, sy, tw, th, ov, oDef, b, eng, tile.terrain === "water", night, isBlueprint, bpMode, gx, gy, t, isMacroLOD);
            }
          } else if (drawGroundTrack) {
            this._drawTrack(ctx, sx, sy, tw, th, b, bDef, tile.terrain === "water", night, isBlueprint, bpMode, gx, gy, isMacroLOD);
            if (drawGroundOverlay) {
              this._drawTrack(ctx, sx, sy, tw, th, ov, oDef, tile.terrain === "water", night, isBlueprint, bpMode, gx, gy, isMacroLOD);
            }
          } else if (drawGroundOverlay) {
            this._drawTrack(ctx, sx, sy, tw, th, ov, oDef, tile.terrain === "water", night, isBlueprint, bpMode, gx, gy, isMacroLOD);
          }
        }
      }
      const selTile = !game2.visitingShowcase && game2.selectedTile ? eng.tileAt(game2.selectedTile.x, game2.selectedTile.y) : null;
      const selDef = selTile && selTile.building ? FACILITY_MAP[selTile.building.id] : null;
      const inspectUtility = selDef ? selDef.powerGen ? "power" : selDef.waterGen ? "water" : null : null;
      if (bpMode === "power" || bpMode === "water" || inspectUtility || game2.vfx.networkPulses.length > 0) {
        this._drawUtilityRoadLines(ctx, game2, eng, cam, H, inspectUtility || bpMode, t, vis);
      }
      const { groundBuckets, elevatedRoadBuckets, elevatedBuckets } = this._collectVisibleTrafficBuckets(eng, vis, minS, maxS, isMacroLOD);
      const entityAlpha = isUnderground ? 0.32 : isBlueprint ? 0.58 : 1;
      for (let s = minS; s <= maxS; s++) {
        const gxStart = Math.max(vis.minGx, s - vis.maxGy);
        const gxEnd = Math.min(vis.maxGx, s - vis.minGy);
        const elevatedRoadDraws = [];
        const elevatedTrackDraws = [];
        for (let gx = gxStart; gx <= gxEnd; gx++) {
          const gy = s - gx;
          const tile = eng.tileAt(gx, gy);
          const [sx, sy] = this.gridToScreen(gx, gy, cam, H, W);
          if (sx < -tw * 3 || sx > W + tw * 3 || sy < -th * 6 || sy > H + th * 6) continue;
          if (tile.building) {
            const def = FACILITY_MAP[tile.building.id];
            if (def && def.isRoad && (tile.building.elevation || 0) > 0) {
              elevatedRoadDraws.push([sx, sy, tile.building, tile.terrain === "water"]);
            } else if (def && def.isTrack && (tile.building.elevation || 0) > 0) {
              elevatedTrackDraws.push([sx, sy, tile.building, def, tile.terrain === "water", gx, gy]);
            } else if (def && !def.isRoad && !def.isTrack) {
              const bScale = game2.visitingShowcase ? 1 : game2.vfx.getTileScale(tile.idx);
              ctx.save();
              if (isUnderground) ctx.globalAlpha = 0.28;
              if (bScale !== 1) {
                ctx.translate(sx, sy);
                ctx.scale(1, bScale);
                ctx.translate(-sx, -sy);
              }
              this._drawFacility(ctx, sx, sy, tw, th, tile.building, night, t, isBlueprint, isMacroLOD, gx, gy);
              ctx.restore();
            }
          } else if (!tile.unlocked && tile.terrain !== "water" && !isOverlay) {
            const hashMod = isMacroLOD ? 10 : 6;
            const orgHash = Math.abs((gx * 73 + gy * 131 ^ gx * 19 + gy * 37 + gx * gy) % hashMod);
            if (tile.terrain === "hill" && orgHash <= 1 || tile.terrain === "grass" && orgHash === 0) {
              const kind = (gx * 7 + gy * 13) % 3 === 0 ? "gold" : "pine";
              const jx = ((gx * 29 + gy * 53) % 7 - 3) * 1.5 * cam.zoom;
              const jy = ((gx * 41 + gy * 17) % 5 - 2) * 1.2 * cam.zoom;
              ctx.save();
              ctx.globalAlpha = 0.82;
              this._drawScenicTree(ctx, sx + jx, sy + 2 * cam.zoom + jy, 0.9 * cam.zoom, kind, isBlueprint, isOverlay, night);
              ctx.restore();
            }
          } else if (tile.terrain === "hill" && !isOverlay && (!isMacroLOD || (gx + gy) % 2 === 0)) {
            this._drawScenicTree(ctx, sx, sy + 2 * cam.zoom, 1 * cam.zoom, "pine", isBlueprint, isOverlay, night);
          }
          if (tile.trackOverlay && (tile.trackOverlay.elevation || 0) > 0) {
            const oDef = FACILITY_MAP[tile.trackOverlay.id];
            if (oDef) {
              elevatedTrackDraws.push([sx, sy, tile.trackOverlay, oDef, tile.terrain === "water", gx, gy]);
            }
          }
        }
        const gBucket = groundBuckets.get(s);
        if (gBucket) {
          if (gBucket.length > 1) gBucket.sort((a, b) => a.depth - b.depth);
          ctx.save();
          if (entityAlpha < 1) ctx.globalAlpha = entityAlpha;
          for (const item of gBucket) {
            if (item.type === "car") {
              this._drawCityCar(ctx, eng, item.ref, cam, H, tw, th, night, isMacroLOD);
            } else if (item.type === "walker") {
              this._drawCityWalker(ctx, eng, item.ref, cam, H, tw, th, night);
            } else if (item.type === "train") {
              this._drawIsoTrain(ctx, eng, item.ref, item.lift, item.isMetro, cam, H, night, isMacroLOD);
            }
          }
          ctx.restore();
        }
        for (const [rsx, rsy, rObj, rWater] of elevatedRoadDraws) {
          this._drawRoad(
            ctx,
            rsx,
            rsy,
            tw,
            th,
            rObj.roadMask || 0,
            rObj.id,
            night,
            isBlueprint,
            rWater || !!rObj.isBridge,
            rObj.elevation || 0,
            isMacroLOD
          );
        }
        const erBucket = elevatedRoadBuckets.get(s);
        if (erBucket) {
          if (erBucket.length > 1) erBucket.sort((a, b) => a.depth - b.depth);
          ctx.save();
          if (entityAlpha < 1) ctx.globalAlpha = entityAlpha;
          for (const item of erBucket) {
            this._drawCityCar(ctx, eng, item.ref, cam, H, tw, th, night, isMacroLOD);
          }
          ctx.restore();
        }
        for (const [esx, esy, eObj, eDef, eWater, egx, egy] of elevatedTrackDraws) {
          this._drawTrack(ctx, esx, esy, tw, th, eObj, eDef, eWater, night, isBlueprint, bpMode, egx, egy, isMacroLOD);
        }
        const eBucket = elevatedBuckets.get(s);
        if (eBucket) {
          if (eBucket.length > 1) eBucket.sort((a, b) => a.depth - b.depth);
          ctx.save();
          if (entityAlpha < 1) ctx.globalAlpha = entityAlpha;
          for (const item of eBucket) {
            this._drawIsoTrain(ctx, eng, item.ref, item.lift, item.isMetro, cam, H, night, isMacroLOD);
          }
          ctx.restore();
        }
      }
      if (!game2.visitingShowcase && !isMacroLOD) {
        this._drawStatusWarnings(ctx, eng, cam, H, t, vis);
      }
      this._drawVFX(ctx, game2.vfx, cam, H, !!game2.pendingPlacement || !!game2.pendingRoad);
      if (!game2.visitingShowcase && !game2.overlay) {
        this._drawExpansionParcels(ctx, game2, eng, cam, H, t, true);
      }
      if (!game2.visitingShowcase && game2.pendingRoad) {
        this._drawPendingRoad(ctx, game2, cam, H, t);
      }
      if (!game2.visitingShowcase) {
        if (game2.pendingPlacement) {
          this._drawPendingPlacement(ctx, game2, cam, H, t);
        } else if (game2.selectedTile) {
          const st = eng.tileAt(game2.selectedTile.x, game2.selectedTile.y);
          if (st && st.building) {
            const sDef = FACILITY_MAP[st.building.id];
            if (sDef.radius) {
              this._drawCoverageRing(ctx, st.x, st.y, sDef.radius, sDef.color, cam, H);
            }
            const [ssx, ssy] = this.gridToScreen(st.x, st.y, cam, H, W);
            const spKey = resolveBuildingSpriteKey(st.building);
            const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
            const roofLift = sp ? tw * 2 * (sp.tileSpan || 1.22) * (sp.h / sp.w) * (sp.anchorY || 0.96) - th * 0.92 + 6 : 28 * cam.zoom;
            const bob = Math.sin(t * 5.2) * 3.5;
            const py = ssy - roofLift - 10 + bob;
            const themeCol = BUILDING_STYLES[st.building.id] && BUILDING_STYLES[st.building.id].theme || "#38BDF8";
            ctx.save();
            ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
            ctx.beginPath();
            ctx.moveTo(ssx, py + 11);
            ctx.lineTo(ssx - 9, py - 2);
            ctx.lineTo(ssx + 9, py - 2);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = themeCol;
            ctx.beginPath();
            ctx.moveTo(ssx, py + 9);
            ctx.lineTo(ssx - 8, py - 4);
            ctx.lineTo(ssx + 8, py - 4);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#FFFFFF";
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.restore();
          }
        }
      }
      if (night < 0.5 && !isOverlay) {
        this._drawCoastalBirdsAndClouds(ctx, game2.vfx, night, cam, H);
      }
    }
    _drawScenicTree(ctx, sx, sy, scale, kind, isBlueprint, isOverlay, night) {
      const spKey = kind === "gold" ? "tree_autumn" : "tree_pine";
      const sp = this.assets ? this.assets.getSprite(spKey) : null;
      if (sp && !isOverlay) {
        const drawW = 46 * scale;
        const drawH = drawW * (sp.h / sp.w);
        ctx.save();
        if (!isBlueprint) {
          ctx.fillStyle = night > 0.35 ? "rgba(6, 14, 24, 0.36)" : "rgba(18, 42, 22, 0.24)";
          ctx.beginPath();
          ctx.ellipse(sx + 2.5 * scale, sy + 2.2 * scale, Math.max(0.5, 11.5 * scale), Math.max(0.5, 5.4 * scale), 0, 0, Math.PI * 2);
          ctx.fill();
        }
        if (isBlueprint) ctx.globalAlpha = 0.42;
        else if (night > 0.35) ctx.globalAlpha = 0.85;
        ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, sx - drawW * sp.anchorX, sy - drawH * sp.anchorY + 6 * scale, drawW, drawH);
        ctx.restore();
        return;
      }
      const sz = Math.max(1, 10 * scale);
      ctx.fillStyle = isBlueprint ? "#84A8D1" : isOverlay ? "#263447" : kind === "gold" ? "#D99B26" : "#256F35";
      ctx.beginPath();
      ctx.arc(sx, sy - sz * 0.7, Math.max(0.5, sz * 0.75), 0, Math.PI * 2);
      ctx.fill();
    }
    _drawSurroundingWorld(ctx, eng, cam, H, night, t, isBlueprint, isOverlay, isMacroLOD = false) {
      var _a;
      const pt = (gx, gy) => this.gridToScreen(gx, gy, cam, H);
      const s = cam.zoom;
      const drawPoly = (pts, col) => {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
      };
      if (!isOverlay) {
        const patches = [
          [20, 20, 240, "rgba(154, 212, 86, 0.14)"],
          [30, 18, 220, "rgba(112, 174, 62, 0.13)"],
          [24, 30, 250, "rgba(146, 200, 78, 0.13)"],
          [10, 24, 220, "rgba(78, 140, 50, 0.12)"]
        ];
        for (const [px, py, rad, col] of patches) {
          const [sx, sy] = pt(px, py);
          const outerR = Math.max(10, rad * s);
          const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, outerR);
          g.addColorStop(0, col);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(sx, sy, outerR, Math.max(0.5, outerR * 0.56), 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const surfCol = isBlueprint ? "#9BC0E6" : isOverlay ? "#142C45" : lerpColor("#44D1DC", "#144460", night * 0.82);
      const shoalCol = isBlueprint ? "#91B8E2" : isOverlay ? "#112840" : lerpColor("#27B2D2", "#0E3654", night * 0.82);
      const midCol = isBlueprint ? "#85AEDB" : isOverlay ? "#0E2034" : lerpColor("#1A89BE", "#0A2945", night * 0.83);
      const deepCol = isBlueprint ? "#78A3D2" : isOverlay ? "#0C1A2A" : lerpColor("#136CA1", "#071E36", night * 0.85);
      const abyssCol = isBlueprint ? "#6994C4" : isOverlay ? "#081320" : lerpColor("#0B4B7D", "#041326", night * 0.88);
      const edge = MAX_GRID_SIZE - 0.5;
      const [oStartX, oStartY] = pt(24, edge);
      const [oEndX, oEndY] = pt(34, edge + 22);
      const oceanGrad = ctx.createLinearGradient(oStartX, oStartY, oEndX, oEndY);
      oceanGrad.addColorStop(0, deepCol);
      oceanGrad.addColorStop(0.35, deepCol);
      oceanGrad.addColorStop(0.75, lerpColor(deepCol, abyssCol, 0.55));
      oceanGrad.addColorStop(1, abyssCol);
      drawPoly([pt(-34, edge), pt(edge, edge), pt(edge, 18), pt(74, 18), pt(74, 88), pt(-34, 88)], oceanGrad);
      const isOuterSouthLand = (gx) => {
        if (gx < 0 || gx >= MAX_GRID_SIZE) return true;
        const tSouth = eng.tileAt(gx, MAX_GRID_SIZE - 1);
        return !tSouth || tSouth.terrain !== "water";
      };
      const isOuterEastLand = (gy) => {
        if (gy < 0 || gy >= MAX_GRID_SIZE) return true;
        const tEast = eng.tileAt(MAX_GRID_SIZE - 1, gy);
        return !tEast || tEast.terrain !== "water";
      };
      const drawCoastalGradientStrip = (pA, pB, pC, pD, gFrom, gTo) => {
        const grad = ctx.createLinearGradient(gFrom[0], gFrom[1], gTo[0], gTo[1]);
        grad.addColorStop(0, surfCol);
        grad.addColorStop(0.2, shoalCol);
        grad.addColorStop(0.5, midCol);
        grad.addColorStop(0.84, deepCol);
        grad.addColorStop(1, "rgba(19, 108, 161, 0)");
        drawPoly([pA, pB, pC, pD], grad);
      };
      let runStart = null;
      for (let gx = -16; gx <= MAX_GRID_SIZE; gx++) {
        const land = gx < MAX_GRID_SIZE && isOuterSouthLand(gx);
        if (land && runStart === null) runStart = gx - 0.5;
        if (!land && runStart !== null) {
          const runEnd = gx - 0.5;
          const midGx = (runStart + runEnd) * 0.5;
          drawCoastalGradientStrip(
            pt(runStart, edge),
            pt(runEnd, edge),
            pt(runEnd, edge + 5.2),
            pt(runStart, edge + 5.2),
            pt(midGx, edge),
            pt(midGx, edge + 5.2)
          );
          runStart = null;
        }
      }
      runStart = null;
      for (let gy = 18; gy <= MAX_GRID_SIZE; gy++) {
        const land = gy < MAX_GRID_SIZE && isOuterEastLand(gy);
        if (land && runStart === null) runStart = gy - 0.5;
        if (!land && runStart !== null) {
          const runEnd = gy - 0.5;
          const midGy = (runStart + runEnd) * 0.5;
          drawCoastalGradientStrip(
            pt(edge, runStart),
            pt(edge + 5.2, runStart),
            pt(edge + 5.2, runEnd),
            pt(edge, runEnd),
            pt(edge, midGy),
            pt(edge + 5.2, midGy)
          );
          runStart = null;
        }
      }
      if (!isOverlay && !isMacroLOD) {
        ctx.save();
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        const reefs = [
          [6, edge + 1.8, 1.5, 0.7],
          [15, edge + 2.1, 1.8, 0.85],
          [43, edge + 1.7, 1.4, 0.7],
          [edge + 1.9, 25, 0.85, 1.6],
          [edge + 2.2, 37, 0.9, 1.8]
        ];
        for (const [rx, ry, rw, rh] of reefs) {
          const [sx, sy] = pt(rx, ry);
          if (sx < -60 || sx > this.W + 60 || sy < -40 || sy > H + 40) continue;
          ctx.fillStyle = night > 0.4 ? "rgba(6, 26, 46, 0.24)" : "rgba(11, 78, 114, 0.16)";
          ctx.beginPath();
          ctx.ellipse(sx, sy, Math.max(0.5, rw * ISO_TW * 0.45 * s), Math.max(0.5, rh * ISO_TH * 0.55 * s), -0.25, 0, Math.PI * 2);
          ctx.fill();
        }
        const drawOrganicSurf = (runs, isPrimary) => {
          const foamCol = night > 0.4 ? "186,230,253" : "255,255,255";
          for (const pts of runs) {
            if (pts.length < 2) continue;
            ctx.strokeStyle = `rgba(${foamCol}, ${isPrimary ? night > 0.4 ? 0.22 : 0.34 : night > 0.4 ? 0.12 : 0.18})`;
            ctx.lineWidth = Math.max(1.6, (isPrimary ? 5.2 : 3) * s);
            ctx.beginPath();
            ctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) {
              const mx = (pts[i - 1][0] + pts[i][0]) * 0.5;
              const my = (pts[i - 1][1] + pts[i][1]) * 0.5;
              ctx.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], mx, my);
            }
            ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
            ctx.stroke();
            ctx.strokeStyle = `rgba(${foamCol}, ${isPrimary ? night > 0.4 ? 0.52 : 0.8 : night > 0.4 ? 0.24 : 0.4})`;
            ctx.lineWidth = Math.max(1, (isPrimary ? 1.85 : 1.15) * s);
            ctx.stroke();
            if (isPrimary) {
              ctx.fillStyle = `rgba(${foamCol}, ${night > 0.4 ? 0.36 : 0.58})`;
              for (let i = 0; i < pts.length; i += 2) {
                const [fx, fy] = pts[i];
                if (fx < -20 || fx > this.W + 20 || fy < -20 || fy > H + 20) continue;
                ctx.beginPath();
                ctx.ellipse(fx, fy, Math.max(0.5, (2.6 + i % 3 * 0.9) * s), Math.max(0.5, 1.15 * s), -0.3, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        };
        const buildCoastalRuns = (isSouth) => {
          const pRuns = [];
          const sRuns = [];
          let curP = [];
          let curS = [];
          const start = isSouth ? -12 : 18;
          const end = MAX_GRID_SIZE - 1;
          for (let k = start; k <= end; k += 0.5) {
            const idx = Math.floor(k);
            const land = isSouth ? isOuterSouthLand(idx) : isOuterEastLand(idx);
            if (land) {
              const tide = Math.sin(t * 1.45 + k * 0.22) * 0.14;
              const scallop = Math.sin(t * 2.35 + k * 0.95) * 0.09 + Math.cos(k * 1.7) * 0.06;
              const w2 = Math.cos(t * 1.65 + k * 0.58) * 0.14;
              curP.push(isSouth ? pt(k, edge + 0.3 + tide + scallop) : pt(edge + 0.3 + tide + scallop, k));
              curS.push(isSouth ? pt(k, edge + 1.1 + w2) : pt(edge + 1.1 + w2, k));
            } else if (curP.length) {
              pRuns.push(curP);
              sRuns.push(curS);
              curP = [];
              curS = [];
            }
          }
          if (curP.length) {
            pRuns.push(curP);
            sRuns.push(curS);
          }
          return [pRuns, sRuns];
        };
        const [southP, southS] = buildCoastalRuns(true);
        const [eastP, eastS] = buildCoastalRuns(false);
        drawOrganicSurf(southS, false);
        drawOrganicSurf(southP, true);
        drawOrganicSurf(eastS, false);
        drawOrganicSurf(eastP, true);
        const swells = [
          [-2, edge + 3.2],
          [5, edge + 4.4],
          [11, edge + 2.8],
          [17, edge + 5.8],
          [23, edge + 3.5],
          [29, edge + 6.4],
          [36, edge + 4.1],
          [43, edge + 5.3],
          [9, edge + 7.8],
          [20, edge + 9],
          [32, edge + 8.6],
          [44, edge + 9.4],
          [26, edge + 12.2],
          [38, edge + 11.5],
          [edge + 3.2, 22],
          [edge + 5.1, 27],
          [edge + 3.4, 33],
          [edge + 6.3, 38],
          [edge + 3.9, 43],
          [edge + 8.2, 25],
          [edge + 7.6, 35],
          [edge + 9.5, 42],
          [edge + 5.8, edge + 5.5],
          [edge + 8.8, edge + 8.2]
        ];
        for (let i = 0; i < swells.length; i++) {
          const drift = Math.sin(t * 1.1 + i * 1.37) * 0.48;
          const bob = Math.cos(t * 0.9 + i * 0.83) * 0.16;
          const [sx, sy] = pt(swells[i][0] + drift, swells[i][1] + bob);
          if (sx < -50 || sx > this.W + 50 || sy < -30 || sy > H + 30) continue;
          const len = (13 + i % 4 * 4.5) * s;
          ctx.strokeStyle = night > 0.4 ? "rgba(3, 14, 30, 0.36)" : "rgba(8, 56, 94, 0.22)";
          ctx.lineWidth = Math.max(1.2, 2.2 * s);
          ctx.beginPath();
          ctx.moveTo(sx - len, sy + 2.4 * s);
          ctx.quadraticCurveTo(sx, sy - 0.8 * s, sx + len, sy + 2.4 * s);
          ctx.stroke();
          ctx.strokeStyle = night > 0.4 ? "rgba(186,230,253,0.22)" : "rgba(240,251,255,0.42)";
          ctx.lineWidth = Math.max(0.9, 1.45 * s);
          ctx.beginPath();
          ctx.moveTo(sx - len * 0.88, sy + 0.8 * s);
          ctx.quadraticCurveTo(sx, sy - 2.4 * s, sx + len * 0.88, sy + 0.8 * s);
          ctx.stroke();
          const glint = Math.sin(t * 2.7 + i * 2.13);
          if (glint > 0.32) {
            const ga = (glint - 0.32) / 0.68;
            ctx.fillStyle = night > 0.4 ? `rgba(224,242,254,${ga * 0.55})` : `rgba(255,253,230,${ga * 0.88})`;
            ctx.beginPath();
            ctx.ellipse(sx + (i % 2 ? 4 : -4) * s, sy - 1.8 * s, Math.max(0.5, 3.6 * s), Math.max(0.5, 1.15 * s), 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const buoys = [
          [20.5, edge + 2.2, "#EF4444"],
          [35.2, edge + 2, "#10B981"],
          [edge + 2.1, 31.5, "#EF4444"]
        ];
        for (let i = 0; i < buoys.length; i++) {
          const [bx, by, bCol] = buoys[i];
          const [sx, sy] = pt(bx, by);
          if (sx < -20 || sx > this.W + 20 || sy < -20 || sy > H + 20) continue;
          const bobY = Math.sin(t * 2.6 + i * 1.9) * 1.2 * s;
          const rp = posMod(t * 0.55 + i * 0.33, 1);
          ctx.strokeStyle = `rgba(255,255,255,${(1 - rp) * 0.42})`;
          ctx.lineWidth = Math.max(0.7, 0.95 * s);
          ctx.beginPath();
          ctx.ellipse(sx, sy + 1 * s, Math.max(0.5, (3 + rp * 6.5) * s), Math.max(0.5, (1.4 + rp * 3) * s), 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = bCol;
          ctx.beginPath();
          ctx.moveTo(sx, sy - 5.2 * s + bobY);
          ctx.lineTo(sx + 2.4 * s, sy + 0.6 * s + bobY);
          ctx.lineTo(sx - 2.4 * s, sy + 0.6 * s + bobY);
          ctx.closePath();
          ctx.fill();
          if (night > 0.25 && Math.sin(t * 4.5 + i * 2) > 0.1) {
            ctx.fillStyle = bCol === "#EF4444" ? "#FCA5A5" : "#6EE7B7";
            ctx.beginPath();
            ctx.arc(sx, sy - 5.4 * s + bobY, Math.max(0.9, 1.5 * s), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const boats = [
          [24 + Math.sin(t * 0.2) * 3.2, edge + 3.1 + Math.cos(t * 0.18) * 0.45, Math.cos(t * 0.2) >= 0 ? 1 : -1, "sail"],
          [40 + Math.cos(t * 0.17) * 2.6, edge + 2.6 + Math.sin(t * 0.22) * 0.4, -Math.sin(t * 0.17) >= 0 ? 1 : -1, "yacht"],
          [13 + Math.sin(t * 0.15 + 1.2) * 2.4, edge + 4.4 + Math.cos(t * 0.16) * 0.35, Math.cos(t * 0.15 + 1.2) >= 0 ? 1 : -1, "sail"],
          [edge + 3.2 + Math.sin(t * 0.21) * 0.35, 36 + Math.cos(t * 0.16) * 2.8, Math.sin(t * 0.16) >= 0 ? -1 : 1, "sail"]
        ];
        for (const [bx, by, dir, bKind] of boats) {
          const [sx, sy] = pt(bx, by);
          if (sx < -42 || sx > this.W + 42 || sy < -32 || sy > H + 32) continue;
          ctx.strokeStyle = night > 0.4 ? "rgba(186,230,253,0.22)" : "rgba(255,255,255,0.34)";
          ctx.lineWidth = Math.max(1.2, 2.2 * s);
          ctx.beginPath();
          ctx.moveTo(sx - dir * 5 * s, sy + 2 * s);
          ctx.lineTo(sx - dir * 24 * s, sy - 1.5 * s);
          ctx.moveTo(sx - dir * 5 * s, sy + 2.4 * s);
          ctx.lineTo(sx - dir * 22 * s, sy + 6.4 * s);
          ctx.stroke();
          ctx.strokeStyle = night > 0.4 ? "rgba(224,242,254,0.4)" : "rgba(255,255,255,0.68)";
          ctx.lineWidth = Math.max(0.8, 1.1 * s);
          ctx.beginPath();
          ctx.moveTo(sx - dir * 5 * s, sy + 2 * s);
          ctx.lineTo(sx - dir * 16 * s, sy - 0.3 * s);
          ctx.moveTo(sx - dir * 5 * s, sy + 2.2 * s);
          ctx.lineTo(sx - dir * 15 * s, sy + 4.8 * s);
          ctx.stroke();
          ctx.fillStyle = "rgba(6, 26, 48, 0.28)";
          ctx.beginPath();
          ctx.ellipse(sx, sy + 3.4 * s, Math.max(0.5, (bKind === "yacht" ? 8.5 : 6.8) * s), Math.max(0.5, 2.3 * s), 0, 0, Math.PI * 2);
          ctx.fill();
          if (bKind === "yacht") {
            ctx.fillStyle = "#F8FAFC";
            ctx.beginPath();
            ctx.moveTo(sx - 8 * s, sy + 0.5 * s);
            ctx.lineTo(sx + dir * 9.5 * s, sy - 0.6 * s);
            ctx.lineTo(sx + dir * 5.5 * s, sy + 3 * s);
            ctx.lineTo(sx - 6.5 * s, sy + 3 * s);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#0284C7";
            ctx.fillRect(sx - 4.5 * s, sy - 2.6 * s, 8 * s, 2.4 * s);
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(sx - 3.5 * s, sy - 4.4 * s, 6 * s, 2 * s);
          } else {
            ctx.fillStyle = "#CBD5E1";
            ctx.beginPath();
            ctx.moveTo(sx - 6.5 * s, sy);
            ctx.lineTo(sx + 6.5 * s, sy);
            ctx.lineTo(sx + 4 * s, sy + 2.9 * s);
            ctx.lineTo(sx - 4.5 * s, sy + 2.9 * s);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#FFFFFF";
            ctx.beginPath();
            ctx.moveTo(sx, sy - 12 * s);
            ctx.lineTo(sx + dir * 6.5 * s, sy - 1 * s);
            ctx.lineTo(sx, sy - 1 * s);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "#E2E8F0";
            ctx.beginPath();
            ctx.moveTo(sx - dir * 0.6 * s, sy - 10.2 * s);
            ctx.lineTo(sx - dir * 4.8 * s, sy - 1.2 * s);
            ctx.lineTo(sx - dir * 0.6 * s, sy - 1.2 * s);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.restore();
      }
      const hwRow = (_a = eng.mapDef.highwayRow) != null ? _a : 23;
      const hwStart = pt(-1.85, -18);
      const hwEnd = pt(-1.85, MAX_GRID_SIZE + 16);
      const drawRoadRibbon = (a, b, width, col) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = width;
        ctx.lineCap = "butt";
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      };
      const asphaltCol = isBlueprint ? "#D5E4F7" : isOverlay ? "#273449" : lerpColor("#353F4B", "#18212E", night * 0.7);
      const shoulderCol = isBlueprint ? "#9DB9DC" : isOverlay ? "#3B4A62" : lerpColor("#CBD5E1", "#334155", night * 0.65);
      const medianCol = isBlueprint ? "#FFFFFF" : isOverlay ? "#64748B" : "#F59E0B";
      drawRoadRibbon(hwStart, hwEnd, Math.max(4, 24 * s), shoulderCol);
      drawRoadRibbon(hwStart, hwEnd, Math.max(3, 19 * s), asphaltCol);
      if (!isMacroLOD) {
        drawRoadRibbon(hwStart, hwEnd, Math.max(1, 1.8 * s), medianCol);
        const icCenter = pt(-1.85, hwRow);
        const rampEntry = pt(-0.35, hwRow);
        drawRoadRibbon(pt(-16, hwRow), rampEntry, 15 * s, shoulderCol);
        drawRoadRibbon(pt(-16, hwRow), rampEntry, 11.5 * s, asphaltCol);
        ctx.save();
        ctx.strokeStyle = shoulderCol;
        ctx.lineWidth = 8.5 * s;
        ctx.beginPath();
        ctx.ellipse(icCenter[0] - 11 * s, icCenter[1] - 11 * s, 14 * s, 7.5 * s, -0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = asphaltCol;
        ctx.lineWidth = 6 * s;
        ctx.stroke();
        ctx.restore();
      }
      if (!isMacroLOD) {
        for (const [tx, ty, kind, scaleMul] of SCENIC_TREES) {
          const [sx, sy] = pt(tx, ty);
          if (sx < -60 || sx > this.W + 60 || sy < -60 || sy > H + 60) continue;
          this._drawScenicTree(ctx, sx, sy, s * scaleMul, kind, isBlueprint, isOverlay, night);
        }
      }
    }
    _drawMunicipalBorder(ctx, eng, cam, H, isBlueprint, vis = null) {
      const isUnlocked = (gx, gy) => {
        const t = eng.tileAt(gx, gy);
        return !!(t && t.unlocked);
      };
      const minGx = vis ? vis.minGx : 0;
      const maxGx = vis ? vis.maxGx : MAX_GRID_SIZE - 1;
      const minGy = vis ? vis.minGy : 0;
      const maxGy = vis ? vis.maxGy : MAX_GRID_SIZE - 1;
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = isBlueprint ? "rgba(59, 130, 246, 0.7)" : "rgba(255, 255, 255, 0.82)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          if (!isUnlocked(gx, gy)) continue;
          if (!isUnlocked(gx, gy - 1)) {
            const a = this.gridToScreen(gx - 0.5, gy - 0.5, cam, H);
            const b = this.gridToScreen(gx + 0.5, gy - 0.5, cam, H);
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
          }
          if (!isUnlocked(gx + 1, gy)) {
            const a = this.gridToScreen(gx + 0.5, gy - 0.5, cam, H);
            const b = this.gridToScreen(gx + 0.5, gy + 0.5, cam, H);
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
          }
          if (!isUnlocked(gx, gy + 1)) {
            const a = this.gridToScreen(gx + 0.5, gy + 0.5, cam, H);
            const b = this.gridToScreen(gx - 0.5, gy + 0.5, cam, H);
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
          }
          if (!isUnlocked(gx - 1, gy)) {
            const a = this.gridToScreen(gx - 0.5, gy + 0.5, cam, H);
            const b = this.gridToScreen(gx - 0.5, gy - 0.5, cam, H);
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
          }
        }
      }
      ctx.stroke();
      ctx.restore();
    }
    // 绘制可扩建 4×4 新区轮廓、四角勘测红旗与交互式浮动「🔓 扩地 / 🔒」胶囊
    _drawExpansionParcels(ctx, game2, eng, cam, H, t, drawBadgesOnly) {
      const inExpandMode = game2.buildPanel === "expand";
      if (game2.guideline.active && !inExpandMode) return;
      const hideBadges = !!game2.pendingPlacement || !!game2.pendingRoad || !!game2.buildPanel && !inExpandMode;
      for (const sec of LAND_SECTORS) {
        if (eng.isSectorUnlocked(sec.sx, sec.sy)) continue;
        const info = eng.canExpandSector(sec.sx, sec.sy);
        if (!info.adjacent && !inExpandMode) continue;
        const isSel = !!(game2.selectedExpansion && game2.selectedExpansion.sx === sec.sx && game2.selectedExpansion.sy === sec.sy);
        const p0 = this.gridToScreen(sec.x0 - 0.5, sec.y0 - 0.5, cam, H);
        const p1 = this.gridToScreen(sec.x1 + 0.5, sec.y0 - 0.5, cam, H);
        const p2 = this.gridToScreen(sec.x1 + 0.5, sec.y1 + 0.5, cam, H);
        const p3 = this.gridToScreen(sec.x0 - 0.5, sec.y1 + 0.5, cam, H);
        if (!drawBadgesOnly) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(p0[0], p0[1]);
          ctx.lineTo(p1[0], p1[1]);
          ctx.lineTo(p2[0], p2[1]);
          ctx.lineTo(p3[0], p3[1]);
          ctx.closePath();
          if (isSel) {
            const pulse = 0.55 + 0.45 * Math.sin(t * 5);
            ctx.fillStyle = info.ok ? `rgba(52, 211, 153, ${0.22 + pulse * 0.1})` : "rgba(251, 191, 36, 0.2)";
            ctx.fill();
            ctx.strokeStyle = info.ok ? "#4ADE80" : "#FBBF24";
            ctx.lineWidth = 2.8;
            ctx.stroke();
          } else if (info.adjacent) {
            const pulse = 0.5 + 0.5 * Math.sin(t * 3.4 + sec.sx + sec.sy);
            ctx.fillStyle = info.ok ? `rgba(52, 211, 153, ${inExpandMode ? 0.14 + pulse * 0.08 : 0.07 + pulse * 0.05})` : "rgba(15, 23, 42, 0.06)";
            ctx.fill();
            ctx.setLineDash([4, 6]);
            ctx.strokeStyle = info.ok ? "rgba(74, 222, 128, 0.88)" : "rgba(255, 255, 255, 0.58)";
            ctx.lineWidth = info.ok ? 2 : 1.5;
            ctx.stroke();
          } else if (inExpandMode) {
            ctx.setLineDash([3, 7]);
            ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
          ctx.restore();
          continue;
        }
        if (isSel) {
          const flagCol = info.ok ? "#EF4444" : "#F59E0B";
          this._drawSurveyFlag(ctx, sec.x0, sec.y0, cam, H, flagCol);
          this._drawSurveyFlag(ctx, sec.x1, sec.y0, cam, H, flagCol);
          this._drawSurveyFlag(ctx, sec.x1, sec.y1, cam, H, flagCol);
          this._drawSurveyFlag(ctx, sec.x0, sec.y1, cam, H, flagCol);
        }
        if (hideBadges || !info.adjacent) continue;
        const [cx, cy] = this.gridToScreen(sec.x0 + (SECTOR_SIZE - 1) * 0.5, sec.y0 + (SECTOR_SIZE - 1) * 0.5, cam, H);
        const bottomSafe = game2.selectedExpansion ? H - 186 : inExpandMode ? H - 166 : H - (this.isLandscape ? 88 : 105);
        const rightSafe = this.isLandscape ? this.W - 185 : this.W - 44;
        if (cx < 44 || cx > rightSafe || cy < 72 || cy > bottomSafe) continue;
        const bob = info.ok ? Math.sin(t * 4 + sec.sx * 1.1 + sec.sy) * 2.5 : 0;
        const py = cy - 4 + bob;
        const txt = info.ok ? `\u{1F513} \u6269\u5730 $${sec.cost}` : eng.mayorTier < sec.reqTier ? `\u{1F512} Lv.${sec.reqTier} \xB7 $${sec.cost}` : `\u{1F512} $${sec.cost}`;
        ctx.save();
        ctx.font = `800 10.5px ${FONT}`;
        const pillW = Math.max(78, Math.ceil(ctx.measureText(txt).width + 18));
        const pillH = 24;
        roundRect(ctx, cx - pillW / 2, py - pillH / 2, pillW, pillH, 12);
        ctx.fillStyle = isSel ? "rgba(6, 95, 70, 0.96)" : info.ok ? "rgba(6, 78, 59, 0.9)" : "rgba(15, 23, 42, 0.82)";
        ctx.fill();
        ctx.strokeStyle = isSel ? "#FEF08A" : info.ok ? "#4ADE80" : eng.mayorTier < sec.reqTier ? "#94A3B8" : "#FBBF24";
        ctx.lineWidth = isSel ? 2 : 1.4;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = info.ok ? "#ECFDF5" : "#F8FAFC";
        ctx.fillText(txt, cx, py + 0.5);
        ctx.restore();
        this._addBtn(
          cx - pillW / 2,
          py - pillH / 2,
          pillW,
          pillH,
          `\u6269\u5730:${sec.id}`,
          () => game2.selectExpansionSector(sec.sx, sec.sy, { focus: false })
        );
      }
    }
    // 预计算并按地图缓存 48×48 水文元数据：海洋/河流/泻湖分类、离岸水深、8向岸线圆角与河口融合、陆地临水潮汐/河岸生态标记
    _getWaterMeta(eng) {
      const key = eng.mapId || "default";
      const cached = this._waterMetaCache.get(key);
      if (cached) return cached;
      const N = MAX_GRID_SIZE;
      const total = N * N;
      const isWaterGrid = new Uint8Array(total);
      const isSandGrid = new Uint8Array(total);
      for (let i = 0; i < total; i++) {
        const t = eng.grid[i];
        if (!t) continue;
        if (t.terrain === "water") isWaterGrid[i] = 1;
        else if (t.terrain === "sand") isSandGrid[i] = 1;
      }
      const isOobOcean = (x, y) => y >= N || x >= N && y >= 18;
      const isWaterAt = (x, y) => {
        if (x < 0 || y < 0 || x >= N || y >= N) return isOobOcean(x, y);
        return isWaterGrid[y * N + x] === 1;
      };
      const compId = new Int32Array(total).fill(-1);
      const compIsLagoon = [];
      let cid = 0;
      const queue = [];
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const idx = y * N + x;
          if (!isWaterGrid[idx] || compId[idx] !== -1) continue;
          let touchesEdge = false;
          let size = 0;
          queue.length = 0;
          queue.push(idx);
          compId[idx] = cid;
          for (let head = 0; head < queue.length; head++) {
            const cur = queue[head];
            const cx = cur % N;
            const cy = (cur - cx) / N;
            size++;
            if (cx === 0 || cy === 0 || cx === N - 1 || cy === N - 1) touchesEdge = true;
            const nbs = [
              [cx, cy - 1],
              [cx + 1, cy],
              [cx, cy + 1],
              [cx - 1, cy]
            ];
            for (const [nx, ny] of nbs) {
              if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
              const nIdx = ny * N + nx;
              if (isWaterGrid[nIdx] && compId[nIdx] === -1) {
                compId[nIdx] = cid;
                queue.push(nIdx);
              }
            }
          }
          compIsLagoon.push(!touchesEdge && size <= 16);
          cid++;
        }
      }
      const meta = new Array(total).fill(null);
      const depthArr = new Int16Array(total).fill(-1);
      const bfsQ = [];
      const isArchipelago = eng.mapId === "emerald_coast";
      const cardDirs = [
        [1, 0, -1],
        [2, 1, 0],
        [4, 0, 1],
        [8, -1, 0]
      ];
      const diagDirs = [
        [1, 1, -1],
        // NE
        [2, 1, 1],
        // SE
        [4, -1, 1],
        // SW
        [8, -1, -1]
        // NW
      ];
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const idx = y * N + x;
          if (!isWaterGrid[idx]) continue;
          let kind = "river";
          if (compIsLagoon[compId[idx]]) {
            kind = "lagoon";
          } else if (isArchipelago) {
            kind = "ocean";
          } else {
            let wCount5 = 0;
            for (let dy = -2; dy <= 2; dy++) {
              for (let dx = -2; dx <= 2; dx++) {
                if (isWaterAt(x + dx, y + dy)) wCount5++;
              }
            }
            kind = wCount5 >= 14 ? "ocean" : "river";
          }
          let landMask = 0;
          let sandMask = 0;
          for (const [bit, dx, dy] of cardDirs) {
            const nx = x + dx;
            const ny = y + dy;
            if (!isWaterAt(nx, ny)) {
              landMask |= bit;
              if (nx >= 0 && ny >= 0 && nx < N && ny < N && isSandGrid[ny * N + nx]) {
                sandMask |= bit;
              }
            }
          }
          let diagLandMask = 0;
          for (const [bit, dx, dy] of diagDirs) {
            if (!isWaterAt(x + dx, y + dy)) diagLandMask |= bit;
          }
          if (landMask !== 0) {
            depthArr[idx] = 0;
            bfsQ.push(idx);
          }
          meta[idx] = {
            kind,
            depth: 0,
            landMask,
            sandMask,
            diagLandMask,
            nearOcean: false,
            estuaryBlend: 0,
            flowDx: 0,
            flowDy: 1,
            hasBoat: false
          };
        }
      }
      for (let head = 0; head < bfsQ.length; head++) {
        const cur = bfsQ[head];
        const cx = cur % N;
        const cy = (cur - cx) / N;
        const d = depthArr[cur];
        for (const [, dx, dy] of cardDirs) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
          const nIdx = ny * N + nx;
          if (isWaterGrid[nIdx] && depthArr[nIdx] === -1) {
            depthArr[nIdx] = d + 1;
            bfsQ.push(nIdx);
          }
        }
      }
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const idx = y * N + x;
          const m = meta[idx];
          if (!m) continue;
          m.depth = depthArr[idx] >= 0 ? Math.min(3, depthArr[idx]) : 2;
          if (m.kind === "river") {
            let fx = 0;
            let fy = 1.1;
            let oceanDist = 9;
            for (let dy = -3; dy <= 3; dy++) {
              for (let dx = -3; dx <= 3; dx++) {
                if (!dx && !dy) continue;
                const nx = x + dx;
                const ny = y + dy;
                if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
                const nm = meta[ny * N + nx];
                if (!nm) continue;
                if (nm.kind === "ocean") {
                  const dist = Math.abs(dx) + Math.abs(dy);
                  if (dist < oceanDist) oceanDist = dist;
                  if (dist <= 2) m.nearOcean = true;
                }
                if (dy > 0 && Math.abs(dx) <= 1 && Math.abs(dy) <= 2) {
                  fx += dx * 0.55;
                  fy += dy * 0.85;
                }
              }
            }
            const len = Math.hypot(fx, fy) || 1;
            m.flowDx = fx / len;
            m.flowDy = fy / len;
            m.estuaryBlend = oceanDist <= 1 ? 0.72 : oceanDist === 2 ? 0.44 : oceanDist === 3 ? 0.2 : 0;
            if (y % 11 === 5 && (m.landMask === 8 || m.landMask === 0)) {
              m.hasBoat = true;
            }
          }
        }
      }
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const idx = y * N + x;
          if (isWaterGrid[idx]) continue;
          let riverMask = 0;
          let oceanMask = 0;
          for (const [bit, dx, dy] of cardDirs) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= N || ny >= N) {
              if (isOobOcean(nx, ny)) oceanMask |= bit;
              continue;
            }
            const wm = meta[ny * N + nx];
            if (!wm) continue;
            if (wm.kind === "river") riverMask |= bit;
            else if (wm.kind === "ocean") oceanMask |= bit;
          }
          if (riverMask || oceanMask) {
            meta[idx] = { kind: "land", riverMask, oceanMask };
          }
        }
      }
      this._waterMetaCache.set(key, meta);
      return meta;
    }
    _drawWaterTile(ctx, sx, sy, tw, th, tile, wMeta, night, t, bpMode, isMacroLOD = false) {
      const isBlueprint = bpMode === "power" || bpMode === "water" || bpMode === "zone";
      const isUnderground = bpMode === "underground";
      const isOverlay = bpMode !== "normal";
      const kind = wMeta && wMeta.kind !== "land" ? wMeta.kind : "ocean";
      const depth = wMeta ? wMeta.depth || 0 : 0;
      const landMask = wMeta ? wMeta.landMask || 0 : 0;
      const sandMask = wMeta ? wMeta.sandMask || 0 : 0;
      const diagLandMask = wMeta ? wMeta.diagLandMask || 0 : 0;
      const estuary = wMeta ? wMeta.estuaryBlend || 0 : 0;
      const s = tw / ISO_TW;
      isoDiamond(ctx, sx, sy, tw + 0.85, th + 0.85);
      if (isUnderground) {
        ctx.fillStyle = kind === "river" ? "#193B47" : "#162D45";
        ctx.fill();
        return;
      }
      if (isBlueprint) {
        ctx.fillStyle = kind === "river" ? "#8AC7CF" : depth === 0 ? "#9DC0E6" : "#89AFDA";
        ctx.fill();
        if (landMask && !isMacroLOD) {
          ctx.strokeStyle = "rgba(59, 130, 246, 0.38)";
          ctx.lineWidth = Math.max(0.8, 1.1 * s);
          ctx.stroke();
        }
        return;
      }
      if (isOverlay) {
        ctx.fillStyle = kind === "river" ? "#0F3340" : depth === 0 ? "#11304C" : "#0B2036";
        ctx.fill();
        return;
      }
      ctx.save();
      ctx.clip();
      const diagH = Math.hypot(tw, th) || 1;
      const halfSpan = tw * th / diagH;
      const makeEdgeGrad = (nx, ny) => ctx.createLinearGradient(sx - nx * halfSpan, sy - ny * halfSpan, sx + nx * halfSpan, sy + ny * halfSpan);
      const nNx = -th / diagH;
      const nNy = tw / diagH;
      const wNx = th / diagH;
      const wNy = tw / diagH;
      if (kind === "river") {
        const bankDay = lerpColor("#3CBCA9", "#40C6D4", estuary);
        const midDay = lerpColor("#1E8E9E", "#219AC3", estuary);
        const deepDay = lerpColor("#146D86", "#1A80B0", estuary);
        const bankCol = lerpColor(bankDay, "#0E3843", night * 0.82);
        const midCol = lerpColor(midDay, "#092B39", night * 0.83);
        const deepCol = lerpColor(deepDay, "#06202F", night * 0.84);
        const hasW = !!(landMask & 8);
        const hasE = !!(landMask & 2);
        const hasN = !!(landMask & 1);
        const hasS = !!(landMask & 4);
        if (!isMacroLOD && hasW !== hasE) {
          const g = hasW ? makeEdgeGrad(wNx, wNy) : makeEdgeGrad(-wNx, -wNy);
          g.addColorStop(0, bankCol);
          g.addColorStop(0.36, midCol);
          g.addColorStop(1, deepCol);
          ctx.fillStyle = g;
        } else if (!isMacroLOD && hasN !== hasS) {
          const g = hasN ? makeEdgeGrad(nNx, nNy) : makeEdgeGrad(-nNx, -nNy);
          g.addColorStop(0, bankCol);
          g.addColorStop(0.36, midCol);
          g.addColorStop(1, deepCol);
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = landMask ? midCol : deepCol;
        }
        ctx.fill();
      } else if (kind === "lagoon") {
        const shimmer = isMacroLOD ? 0 : (Math.sin(t * 1.6 + tile.x * 0.8 + tile.y * 0.6) * 0.5 + 0.5) * 0.14;
        const rim = lerpColor(lerpColor("#4AD6CA", "#6BE4D8", shimmer), "#134456", night * 0.8);
        const core = lerpColor("#1E99A8", "#0A2F40", night * 0.82);
        const lg = ctx.createRadialGradient(sx, sy, Math.max(1, 2 * s), sx, sy, Math.max(4, tw * 0.95));
        lg.addColorStop(0, core);
        lg.addColorStop(0.7, rim);
        lg.addColorStop(1, rim);
        ctx.fillStyle = lg;
        ctx.fill();
      } else {
        const cShallow = lerpColor("#44D1DC", "#144460", night * 0.82);
        const cMid = lerpColor("#1E95C6", "#0B2D4A", night * 0.83);
        const cDeep = lerpColor("#136CA1", "#071E36", night * 0.85);
        if (depth === 0 && !isMacroLOD && landMask) {
          let nx = 0;
          let ny = 0;
          if (landMask & 1) {
            nx += nNx;
            ny += nNy;
          }
          if (landMask & 4) {
            nx -= nNx;
            ny -= nNy;
          }
          if (landMask & 8) {
            nx += wNx;
            ny += wNy;
          }
          if (landMask & 2) {
            nx -= wNx;
            ny -= wNy;
          }
          const nLen = Math.hypot(nx, ny);
          if (nLen > 0.01) {
            const og = makeEdgeGrad(nx / nLen, ny / nLen);
            og.addColorStop(0, cShallow);
            og.addColorStop(0.55, lerpColor(cShallow, cMid, 0.56));
            og.addColorStop(1, cMid);
            ctx.fillStyle = og;
          } else {
            ctx.fillStyle = cShallow;
          }
        } else if (depth === 1 && !isMacroLOD) {
          const og = makeEdgeGrad(nNx, nNy);
          og.addColorStop(0, cMid);
          og.addColorStop(1, cDeep);
          ctx.fillStyle = og;
        } else {
          ctx.fillStyle = depth === 0 ? cShallow : depth === 1 ? cMid : cDeep;
        }
        ctx.fill();
      }
      const bankDrop = Math.max(2.2, (kind === "river" ? 5.6 : 5) * s);
      const sandDrop = Math.max(1.4, 3 * s);
      const grassLip = Math.max(1.1, 1.9 * s);
      if (landMask & 1) {
        const isSand = !!(sandMask & 1);
        const drop = isSand ? sandDrop : bankDrop;
        ctx.fillStyle = isSand ? "rgba(230, 198, 130, 0.22)" : "rgba(10, 44, 58, 0.26)";
        ctx.beginPath();
        ctx.moveTo(sx, sy - th + drop);
        ctx.lineTo(sx + tw, sy + drop);
        ctx.lineTo(sx + tw, sy + drop + 3.4 * s);
        ctx.lineTo(sx, sy - th + drop + 3.4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = isSand ? lerpColor("#D9B56F", "#323A45", night * 0.72) : lerpColor("#7E684C", "#242E3A", night * 0.76);
        ctx.beginPath();
        ctx.moveTo(sx, sy - th);
        ctx.lineTo(sx + tw, sy);
        ctx.lineTo(sx + tw, sy + drop);
        ctx.lineTo(sx, sy - th + drop);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = isSand ? lerpColor("#E9CE8E", "#3D4652", night * 0.7) : lerpColor("#528B35", "#17302A", night * 0.72);
        ctx.beginPath();
        ctx.moveTo(sx, sy - th);
        ctx.lineTo(sx + tw, sy);
        ctx.lineTo(sx + tw, sy + grassLip);
        ctx.lineTo(sx, sy - th + grassLip);
        ctx.closePath();
        ctx.fill();
      }
      if (landMask & 8) {
        const isSand = !!(sandMask & 8);
        const drop = isSand ? sandDrop : bankDrop;
        ctx.fillStyle = isSand ? "rgba(230, 198, 130, 0.2)" : "rgba(10, 44, 58, 0.22)";
        ctx.beginPath();
        ctx.moveTo(sx - tw, sy + drop);
        ctx.lineTo(sx, sy - th + drop);
        ctx.lineTo(sx, sy - th + drop + 3.2 * s);
        ctx.lineTo(sx - tw, sy + drop + 3.2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = isSand ? lerpColor("#E4C37E", "#39424E", night * 0.72) : lerpColor("#9A815F", "#2C3845", night * 0.76);
        ctx.beginPath();
        ctx.moveTo(sx - tw, sy);
        ctx.lineTo(sx, sy - th);
        ctx.lineTo(sx, sy - th + drop);
        ctx.lineTo(sx - tw, sy + drop);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = isSand ? lerpColor("#EED79B", "#424B58", night * 0.7) : lerpColor("#5E9B3C", "#1B3730", night * 0.72);
        ctx.beginPath();
        ctx.moveTo(sx - tw, sy);
        ctx.lineTo(sx, sy - th);
        ctx.lineTo(sx, sy - th + grassLip);
        ctx.lineTo(sx - tw, sy + grassLip);
        ctx.closePath();
        ctx.fill();
      }
      if (!isMacroLOD && kind === "river") {
        const grassCornerCol = lerpColor("#5E9B3C", "#1B3730", night * 0.72);
        const bankCornerCol = lerpColor("#8A7253", "#27323F", night * 0.76);
        const drawRoundedBankCorner = (vx, vy, p1x, p1y, p2x, p2y, isUpper) => {
          if (isUpper) {
            ctx.fillStyle = bankCornerCol;
            ctx.beginPath();
            ctx.moveTo(vx, vy + bankDrop);
            ctx.lineTo(p1x, p1y + bankDrop);
            ctx.quadraticCurveTo(vx, vy + bankDrop + 2 * s, p2x, p2y + bankDrop);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = grassCornerCol;
          ctx.beginPath();
          ctx.moveTo(vx, vy);
          ctx.lineTo(p1x, p1y);
          ctx.quadraticCurveTo(vx * 0.48 + (p1x + p2x) * 0.26, vy * 0.48 + (p1y + p2y) * 0.26, p2x, p2y);
          ctx.closePath();
          ctx.fill();
        };
        if ((landMask & 9) === 9 && !(sandMask & 9)) {
          drawRoundedBankCorner(sx, sy - th, sx - tw * 0.44, sy - th * 0.56, sx + tw * 0.44, sy - th * 0.56, true);
        }
        if ((landMask & 3) === 3 && !(sandMask & 3)) {
          drawRoundedBankCorner(sx + tw, sy, sx + tw * 0.56, sy - th * 0.44, sx + tw * 0.56, sy + th * 0.44, false);
        }
        if ((landMask & 6) === 6 && !(sandMask & 6)) {
          drawRoundedBankCorner(sx, sy + th, sx + tw * 0.44, sy + th * 0.56, sx - tw * 0.44, sy + th * 0.56, false);
        }
        if ((landMask & 12) === 12 && !(sandMask & 12)) {
          drawRoundedBankCorner(sx - tw, sy, sx - tw * 0.56, sy + th * 0.44, sx - tw * 0.56, sy - th * 0.44, false);
        }
        if (diagLandMask && !landMask) {
          const shoalCorners = [
            [1, sx + tw * 0.52, sy - th * 0.34],
            [2, sx + tw * 0.35, sy + th * 0.46],
            [4, sx - tw * 0.52, sy + th * 0.34],
            [8, sx - tw * 0.35, sy - th * 0.46]
          ];
          ctx.fillStyle = night > 0.4 ? "rgba(45, 130, 145, 0.22)" : "rgba(134, 218, 200, 0.3)";
          for (const [bit, cx, cy] of shoalCorners) {
            if (!(diagLandMask & bit)) continue;
            ctx.beginPath();
            ctx.ellipse(cx, cy, Math.max(0.5, 6.2 * s), Math.max(0.5, 3.2 * s), 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      if (!isMacroLOD && landMask & 6) {
        ctx.strokeStyle = night > 0.4 ? "rgba(8, 26, 40, 0.48)" : "rgba(14, 72, 88, 0.36)";
        ctx.lineWidth = Math.max(1.2, 2.2 * s);
        if (landMask & 2) {
          ctx.beginPath();
          ctx.moveTo(sx + tw - 1.2 * s, sy);
          ctx.lineTo(sx, sy + th - 1 * s);
          ctx.stroke();
        }
        if (landMask & 4) {
          ctx.beginPath();
          ctx.moveTo(sx, sy + th - 1 * s);
          ctx.lineTo(sx - tw + 1.2 * s, sy);
          ctx.stroke();
        }
      }
      if (!isMacroLOD) {
        if (kind === "ocean") {
          if (landMask) {
            const surfEdges = [
              [1, sx, sy - th + (sandMask & 1 ? sandDrop : bankDrop), sx + tw, sy + (sandMask & 1 ? sandDrop : bankDrop), -tw * 0.38, th * 0.38],
              [2, sx + tw, sy, sx, sy + th, -tw * 0.38, -th * 0.38],
              [4, sx, sy + th, sx - tw, sy, tw * 0.38, -th * 0.38],
              [8, sx - tw, sy + (sandMask & 8 ? sandDrop : bankDrop), sx, sy - th + (sandMask & 8 ? sandDrop : bankDrop), tw * 0.38, th * 0.38]
            ];
            const surfPhase = Math.sin(t * 2.1 + tile.x * 0.65 + tile.y * 0.55);
            const surfPhase2 = Math.cos(t * 1.75 + tile.x * 0.5 - tile.y * 0.45);
            const foamRgb = night > 0.4 ? "186,230,253" : "255,255,255";
            ctx.lineCap = "round";
            for (const [bit, x0, y0, x1, y1, nx, ny] of surfEdges) {
              if (!(landMask & bit)) continue;
              const k1 = 0.08 + 0.065 * surfPhase;
              const k2 = 0.25 + 0.055 * surfPhase2;
              const mx = (x0 + x1) * 0.5;
              const my = (y0 + y1) * 0.5;
              ctx.strokeStyle = `rgba(${foamRgb}, ${night > 0.4 ? 0.22 : 0.36})`;
              ctx.lineWidth = Math.max(0.9, 1.3 * s);
              ctx.beginPath();
              ctx.moveTo(x0 + nx * k2, y0 + ny * k2);
              ctx.quadraticCurveTo(mx + nx * (k2 + 0.07), my + ny * (k2 + 0.07), x1 + nx * k2, y1 + ny * k2);
              ctx.stroke();
              ctx.strokeStyle = `rgba(${foamRgb}, ${night > 0.4 ? 0.18 : 0.3})`;
              ctx.lineWidth = Math.max(2, 4.2 * s);
              ctx.beginPath();
              ctx.moveTo(x0 + nx * k1, y0 + ny * k1);
              ctx.quadraticCurveTo(mx + nx * (k1 + 0.08), my + ny * (k1 + 0.08), x1 + nx * k1, y1 + ny * k1);
              ctx.stroke();
              ctx.strokeStyle = `rgba(${foamRgb}, ${night > 0.4 ? 0.48 : 0.78})`;
              ctx.lineWidth = Math.max(1.1, 1.75 * s);
              ctx.stroke();
            }
          }
          if (depth >= 1) {
            const drift = Math.sin(t * 1.35 + tile.x * 0.85 + tile.y * 0.7) * 3.8 * s;
            ctx.lineCap = "round";
            ctx.strokeStyle = night > 0.4 ? "rgba(4, 16, 32, 0.3)" : "rgba(8, 56, 94, 0.18)";
            ctx.lineWidth = Math.max(1.1, 1.9 * s);
            ctx.beginPath();
            ctx.moveTo(sx - 7.5 * s + drift, sy + 2 * s);
            ctx.quadraticCurveTo(sx + drift, sy - 0.5 * s, sx + 7.5 * s + drift, sy + 2 * s);
            ctx.stroke();
            ctx.strokeStyle = night > 0.4 ? "rgba(186,230,253,0.22)" : "rgba(240,251,255,0.38)";
            ctx.lineWidth = Math.max(0.9, 1.3 * s);
            ctx.beginPath();
            ctx.moveTo(sx - 6.8 * s + drift, sy + 0.8 * s);
            ctx.quadraticCurveTo(sx + drift, sy - 1.9 * s, sx + 6.8 * s + drift, sy + 0.8 * s);
            ctx.stroke();
          }
          const glint = Math.sin(t * 2.8 + tile.x * 2.3 + tile.y * 1.7);
          if (glint > 0.58) {
            const a = (glint - 0.58) / 0.42;
            ctx.fillStyle = night > 0.4 ? `rgba(224,242,254,${a * 0.48})` : `rgba(255,253,235,${a * 0.8})`;
            ctx.beginPath();
            ctx.ellipse(sx + (tile.x % 2 ? 4 : -4) * s, sy - 1 * s, Math.max(0.5, 2.8 * s), Math.max(0.5, 0.95 * s), 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (kind === "river") {
          const fdx = wMeta ? wMeta.flowDx : 0;
          const fdy = wMeta ? wMeta.flowDy : 1;
          const vx = (fdx - fdy) * tw;
          const vy = (fdx + fdy) * th;
          const vLen = Math.hypot(vx, vy) || 1;
          const ux = vx / vLen;
          const uy = vy / vLen;
          const px = -uy;
          const py = ux;
          const ribCol = night > 0.4 ? "165,243,252" : "236,255,252";
          ctx.lineCap = "round";
          for (let i = 0; i < 3; i++) {
            const seed = posMod(tile.x * 0.37 + tile.y * 0.61 + i * 0.34, 1);
            const p = posMod(t * 0.58 + seed, 1);
            const alpha = Math.sin(p * Math.PI) * (night > 0.4 ? 0.25 : i === 1 ? 0.52 : 0.38);
            const lat = (i - 1) * 4.4 * s + Math.sin(p * Math.PI * 2 + tile.y) * 1.1 * s;
            const along = (p - 0.5) * 16 * s;
            const halfLen = (i === 1 ? 6.2 : 4.4) * s;
            const cx = sx + ux * along + px * lat;
            const cy = sy + 1.4 * s + uy * along + py * lat;
            const bend = Math.sin(t * 2.2 + i * 1.7 + tile.y) * 1.3 * s;
            ctx.strokeStyle = `rgba(${ribCol}, ${alpha})`;
            ctx.lineWidth = Math.max(0.8, (i === 1 ? 1.45 : 1.05) * s);
            ctx.beginPath();
            ctx.moveTo(cx - ux * halfLen, cy - uy * halfLen);
            ctx.quadraticCurveTo(cx + px * bend, cy + py * bend, cx + ux * halfLen, cy + uy * halfLen);
            ctx.stroke();
          }
          const sparkle = Math.sin(t * 3.1 + tile.x * 1.9 + tile.y * 2.4);
          if (sparkle > 0.6) {
            const sa = (sparkle - 0.6) / 0.4;
            ctx.fillStyle = night > 0.4 ? `rgba(186,230,253,${sa * 0.4})` : `rgba(255,254,235,${sa * 0.72})`;
            ctx.beginPath();
            ctx.ellipse(sx + (tile.y % 2 ? 3.5 : -3.5) * s, sy + 0.8 * s, Math.max(0.5, 2.2 * s), Math.max(0.5, 0.85 * s), 0, 0, Math.PI * 2);
            ctx.fill();
          }
          const hasBridgeHere = !!(tile.building || tile.trackOverlay);
          if (!hasBridgeHere && landMask && s >= 0.6) {
            const rHash = tile.x * 31 + tile.y * 17 & 7;
            if (landMask & 8) {
              if (rHash <= 3) {
                ctx.fillStyle = lerpColor("#94A3B8", "#334155", night * 0.65);
                ctx.beginPath();
                ctx.ellipse(sx - tw * 0.34, sy - th * 0.14 + bankDrop * 0.65, Math.max(0.5, 2.4 * s), Math.max(0.5, 1.3 * s), 0.2, 0, Math.PI * 2);
                ctx.fill();
              }
              if (rHash % 2 === 0) {
                const sway = Math.sin(t * 2.4 + tile.y * 0.9) * 1.1 * s;
                const rx = sx - tw * 0.42;
                const ry = sy - th * 0.32 + bankDrop * 0.55;
                ctx.strokeStyle = lerpColor("#4D8B31", "#1A3B2B", night * 0.65);
                ctx.lineWidth = Math.max(0.8, 1.1 * s);
                ctx.beginPath();
                ctx.moveTo(rx, ry);
                ctx.lineTo(rx - 1.5 * s + sway, ry - 4.8 * s);
                ctx.moveTo(rx + 2 * s, ry + 0.8 * s);
                ctx.lineTo(rx + 2.8 * s + sway, ry - 4.2 * s);
                ctx.stroke();
              }
            }
            if (landMask & 1 && rHash % 3 === 0) {
              const sway = Math.sin(t * 2.2 + tile.x * 0.8) * 1 * s;
              const rx = sx + tw * 0.36;
              const ry = sy - th * 0.36 + bankDrop * 0.55;
              ctx.strokeStyle = lerpColor("#3F7C2A", "#163325", night * 0.65);
              ctx.lineWidth = Math.max(0.8, 1.1 * s);
              ctx.beginPath();
              ctx.moveTo(rx, ry);
              ctx.lineTo(rx + 1.2 * s + sway, ry - 4.5 * s);
              ctx.moveTo(rx - 2 * s, ry + 0.6 * s);
              ctx.lineTo(rx - 2.4 * s + sway, ry - 3.8 * s);
              ctx.stroke();
            }
          }
          if (!hasBridgeHere && (wMeta == null ? void 0 : wMeta.hasBoat) && s >= 0.62) {
            const drift = Math.sin(t * 0.42 + tile.y * 0.5) * 4.5 * s;
            const bx = sx + ux * drift;
            const by = sy + 1.5 * s + uy * drift;
            ctx.strokeStyle = night > 0.4 ? "rgba(186,230,253,0.28)" : "rgba(255,255,255,0.52)";
            ctx.lineWidth = Math.max(0.7, 0.95 * s);
            ctx.beginPath();
            ctx.moveTo(bx - ux * 3 * s, by - uy * 3 * s);
            ctx.lineTo(bx - ux * 8.5 * s + px * 2.2 * s, by - uy * 8.5 * s + py * 2.2 * s);
            ctx.moveTo(bx - ux * 3 * s, by - uy * 3 * s);
            ctx.lineTo(bx - ux * 8.5 * s - px * 2.2 * s, by - uy * 8.5 * s - py * 2.2 * s);
            ctx.stroke();
            ctx.fillStyle = "#B45309";
            ctx.beginPath();
            ctx.ellipse(bx, by, Math.max(0.5, 4.2 * s), Math.max(0.5, 1.7 * s), Math.atan2(uy, ux), 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#F8FAFC";
            ctx.beginPath();
            ctx.arc(bx + ux * 0.6 * s, by + uy * 0.6 * s - 0.8 * s, Math.max(0.5, 1.25 * s), 0, Math.PI * 2);
            ctx.fill();
          }
          if (hasBridgeHere) {
            const wp = posMod(t * 0.95 + tile.x * 0.3 + tile.y * 0.4, 1);
            ctx.strokeStyle = `rgba(255,255,255,${(1 - wp) * (night > 0.4 ? 0.3 : 0.62)})`;
            ctx.lineWidth = Math.max(0.8, 1.2 * s);
            ctx.beginPath();
            ctx.ellipse(sx + ux * 3.5 * s, sy + 2 * s + uy * 3.5 * s, Math.max(0.5, (4 + wp * 5.5) * s), Math.max(0.5, (2 + wp * 2.8) * s), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else {
          const rp = posMod(t * 0.45 + tile.x * 0.4 + tile.y * 0.3, 1);
          ctx.strokeStyle = night > 0.4 ? `rgba(165,243,252,${Math.sin(rp * Math.PI) * 0.3})` : `rgba(255,255,255,${Math.sin(rp * Math.PI) * 0.52})`;
          ctx.lineWidth = Math.max(0.8, 1.15 * s);
          ctx.beginPath();
          ctx.ellipse(sx, sy + 1 * s, Math.max(0.5, (3 + rp * 7) * s), Math.max(0.5, (1.5 + rp * 3.5) * s), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    _drawTerrainTile(ctx, sx, sy, tw, th, tile, night, t, bpMode, isMacroLOD = false, wMeta = null) {
      if (tile.terrain === "water") {
        this._drawWaterTile(ctx, sx, sy, tw, th, tile, wMeta, night, t, bpMode, isMacroLOD);
        return;
      }
      isoDiamond(ctx, sx, sy, tw + 0.65, th + 0.65);
      const checker = (tile.x + tile.y) % 2 === 0;
      const isBlueprint = bpMode === "power" || bpMode === "water" || bpMode === "zone";
      const isUnderground = bpMode === "underground";
      const isOverlay = bpMode !== "normal";
      if (isUnderground) {
        ctx.fillStyle = checker ? "#52473B" : "#4A4035";
        ctx.fill();
        if (!isMacroLOD) {
          ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
          ctx.lineWidth = 0.65;
          ctx.stroke();
        }
        return;
      }
      if (isBlueprint) {
        ctx.fillStyle = checker ? "#D5E5F8" : "#CEE0F5";
        ctx.fill();
        if (!isMacroLOD) {
          ctx.strokeStyle = "rgba(59, 130, 246, 0.2)";
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }
        return;
      }
      if (isOverlay) {
        ctx.fillStyle = checker ? "#334155" : "#293548";
        ctx.fill();
        if (!isMacroLOD) {
          ctx.strokeStyle = "rgba(148,163,184,0.22)";
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
        return;
      }
      const s = tw / ISO_TW;
      const bioWave = (Math.sin(tile.x * 0.31 + tile.y * 0.23) * Math.cos(tile.x * 0.17 - tile.y * 0.29) + 1) * 0.5;
      if (tile.terrain === "sand") {
        const sandDay = lerpColor(checker ? "#EED79B" : "#E9D092", "#E2C57E", bioWave * 0.45);
        ctx.fillStyle = lerpColor(sandDay, "#3A414C", night * 0.68);
        ctx.fill();
        if (!isMacroLOD && !tile.building) {
          const oMask = (wMeta == null ? void 0 : wMeta.kind) === "land" ? wMeta.oceanMask || 0 : 0;
          if (oMask) {
            const swash = 0.16 + 0.09 * Math.sin(t * 1.9 + tile.x * 0.5 + tile.y * 0.4);
            ctx.save();
            ctx.clip();
            ctx.strokeStyle = night > 0.4 ? `rgba(26, 36, 48, ${0.42 + swash})` : `rgba(176, 134, 68, ${0.32 + swash})`;
            ctx.lineWidth = Math.max(2.4, 5.8 * s);
            if (oMask & 4) {
              ctx.beginPath();
              ctx.moveTo(sx, sy + th);
              ctx.lineTo(sx - tw, sy);
              ctx.stroke();
            }
            if (oMask & 2) {
              ctx.beginPath();
              ctx.moveTo(sx + tw, sy);
              ctx.lineTo(sx, sy + th);
              ctx.stroke();
            }
            if (oMask & 1) {
              ctx.beginPath();
              ctx.moveTo(sx, sy - th);
              ctx.lineTo(sx + tw, sy);
              ctx.stroke();
            }
            if (oMask & 8) {
              ctx.beginPath();
              ctx.moveTo(sx - tw, sy);
              ctx.lineTo(sx, sy - th);
              ctx.stroke();
            }
            ctx.restore();
          } else if ((tile.x * 13 + tile.y * 7) % 5 === 0) {
            ctx.strokeStyle = night > 0.4 ? "rgba(255,255,255,0.06)" : "rgba(180, 140, 72, 0.22)";
            ctx.lineWidth = Math.max(0.7, 0.9 * s);
            ctx.beginPath();
            ctx.moveTo(sx - 5 * s, sy + 1 * s);
            ctx.quadraticCurveTo(sx, sy - 1 * s, sx + 5 * s, sy + 1 * s);
            ctx.stroke();
          }
        }
      } else if (tile.terrain === "hill") {
        const hillDay = lerpColor(checker ? "#5A9639" : "#559036", "#4D8733", bioWave * 0.5);
        ctx.fillStyle = lerpColor(hillDay, "#18312D", night * 0.68);
        ctx.fill();
        if (!isMacroLOD && !tile.building && (tile.x + tile.y) % 2 === 0) {
          ctx.fillStyle = night > 0.4 ? "rgba(255,255,255,0.03)" : "rgba(190, 235, 130, 0.14)";
          ctx.beginPath();
          ctx.ellipse(sx - 2 * s, sy - 1.5 * s, Math.max(0.5, 9 * s), Math.max(0.5, 4.2 * s), -0.25, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const grassBase = lerpColor(checker ? "#69A440" : "#65A03D", "#5D9839", bioWave * 0.52);
        const rMask = (wMeta == null ? void 0 : wMeta.kind) === "land" ? wMeta.riverMask || 0 : 0;
        const lushGrass = rMask ? lerpColor(grassBase, "#508E36", 0.28) : grassBase;
        ctx.fillStyle = lerpColor(lushGrass, "#1B3632", night * 0.68);
        ctx.fill();
        if (!isMacroLOD && !tile.building && !tile.trackOverlay && s >= 0.62) {
          const h = (tile.x * 53 + tile.y * 97 ^ tile.x * tile.y) & 15;
          if (h === 0 || h === 7) {
            const ox = (h - 3.5) * 1.8 * s;
            const oy = ((tile.x + tile.y) % 3 - 1) * 2.2 * s;
            ctx.strokeStyle = night > 0.4 ? "rgba(40, 95, 70, 0.45)" : "rgba(66, 122, 38, 0.42)";
            ctx.lineWidth = Math.max(0.7, 0.9 * s);
            ctx.beginPath();
            ctx.moveTo(sx + ox, sy + oy);
            ctx.lineTo(sx + ox - 1.4 * s, sy + oy - 3.2 * s);
            ctx.moveTo(sx + ox + 1.2 * s, sy + oy + 0.4 * s);
            ctx.lineTo(sx + ox + 2.4 * s, sy + oy - 2.8 * s);
            ctx.stroke();
            if (h === 0 && night < 0.4) {
              ctx.fillStyle = (tile.x + tile.y) % 2 === 0 ? "rgba(254, 249, 195, 0.78)" : "rgba(255, 255, 255, 0.72)";
              ctx.beginPath();
              ctx.arc(sx + ox + 2.6 * s, sy + oy - 2.2 * s, Math.max(0.5, 1 * s), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    }
    _drawOverlayTint(ctx, sx, sy, tw, th, tile, eng, mode) {
      var _a;
      let col = null;
      let stroke = null;
      const b = tile.building;
      const idx = tile.idx;
      if (mode === "underground") {
        if (b && ((_a = FACILITY_MAP[b.id]) == null ? void 0 : _a.isTransitStation) || tile.trackOverlay && tile.trackOverlay.elevation < 0) {
          col = "rgba(56, 189, 248, 0.38)";
          stroke = "#38BDF8";
        }
      } else if (mode === "transit") {
        const def = b ? FACILITY_MAP[b.id] : null;
        if ((def == null ? void 0 : def.isTransitStation) || (b == null ? void 0 : b.id) === "bus_stop") {
          col = "rgba(14, 165, 233, 0.65)";
          stroke = "#7DD3FC";
        } else if ((def == null ? void 0 : def.isTrack) || tile.trackOverlay) {
          col = "rgba(6, 182, 212, 0.5)";
          stroke = "#67E8F9";
        } else if (def == null ? void 0 : def.isHighway) {
          col = "rgba(249, 115, 22, 0.55)";
          stroke = "#FDBA74";
        } else if (eng.fields.transit[idx] > 0.18) {
          col = "rgba(34, 197, 94, 0.32)";
          stroke = "#86EFAC";
        }
      } else if (mode === "zone") {
        if (!b && eng.isAdjacentToRoad(tile.x, tile.y)) {
          isoDiamond(ctx, sx, sy, tw * 0.92, th * 0.92);
          ctx.fillStyle = "rgba(253, 224, 71, 0.14)";
          ctx.fill();
          ctx.save();
          ctx.setLineDash([4, 3]);
          ctx.strokeStyle = "#EAB308";
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.restore();
        }
        return;
      }
      if (mode === "power") {
        if (b && FACILITY_MAP[b.id].powerGen) {
          col = "rgba(250, 204, 21, 0.5)";
          stroke = "#EAB308";
        } else if (b && !b.powered) {
          col = "rgba(239, 68, 68, 0.45)";
          stroke = "#EF4444";
        } else if (b && !FACILITY_MAP[b.id].isRoad) {
          col = "rgba(253, 224, 71, 0.25)";
          stroke = "#FACC15";
        }
      } else if (mode === "water") {
        if (b && FACILITY_MAP[b.id].waterGen) {
          col = "rgba(14, 165, 233, 0.5)";
          stroke = "#0284C7";
        } else if (b && !b.watered) {
          col = "rgba(249, 115, 22, 0.48)";
          stroke = "#EA580C";
        } else if (b && !FACILITY_MAP[b.id].isRoad) {
          col = "rgba(56, 189, 248, 0.26)";
          stroke = "#0EA5E9";
        }
      } else if (mode === "services") {
        const cov = eng.fields.fire[idx] + eng.fields.police[idx] + eng.fields.health[idx] + eng.fields.edu[idx] + eng.fields.park[idx];
        if (cov >= 2.2) {
          col = "rgba(34, 197, 94, 0.68)";
          stroke = "#86EFAC";
        } else if (cov >= 0.9) {
          col = "rgba(56, 189, 248, 0.6)";
          stroke = "#7DD3FC";
        } else if (cov > 0.15) {
          col = "rgba(250, 204, 21, 0.55)";
          stroke = "#FDE047";
        } else {
          col = "rgba(239, 68, 68, 0.48)";
          stroke = "#FCA5A5";
        }
      } else if (mode === "landvalue") {
        const lv = eng.fields.landValue[idx];
        col = lv >= 82 ? "rgba(250, 204, 21, 0.74)" : lv >= 68 ? "rgba(52, 211, 153, 0.66)" : lv >= 54 ? "rgba(56, 189, 248, 0.56)" : "rgba(100, 116, 139, 0.45)";
        stroke = lv >= 82 ? "#FEF08A" : "#FFFFFF44";
      } else if (mode === "pollution") {
        const pol = eng.fields.pollution[idx];
        const sc = eng.fields.scrub[idx];
        if (pol >= 12) {
          col = "rgba(239, 68, 68, 0.72)";
          stroke = "#FCA5A5";
        } else if (pol >= 4) {
          col = "rgba(245, 158, 11, 0.62)";
          stroke = "#FDE68A";
        } else if (sc >= 6) {
          col = "rgba(34, 197, 94, 0.65)";
          stroke = "#86EFAC";
        } else {
          col = "rgba(16, 185, 129, 0.25)";
          stroke = "#6EE7B744";
        }
      } else if (mode === "happiness") {
        const h = eng.fields.happiness[idx];
        col = h >= 80 ? "rgba(34,197,94,0.7)" : h >= 65 ? "rgba(132,204,22,0.6)" : h >= 50 ? "rgba(250,204,21,0.58)" : "rgba(239,68,68,0.68)";
        stroke = "#FFFFFF55";
      }
      if (!col) return;
      isoDiamond(ctx, sx, sy, tw * 0.94, th * 0.94);
      ctx.fillStyle = col;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
    // 沿道路绘制实时流动的黄色电网线 / 青色供水管（拖放预览电厂/水塔时同步亮起！对应视频 00:52 & 01:07）
    _drawUtilityRoadLines(ctx, game2, eng, cam, H, bpMode, t, vis = null) {
      const activeKinds = [];
      if (bpMode === "power") activeKinds.push({ kind: "power", alpha: 0.95, col: "#FACC15", glow: "#FEF9C3" });
      if (bpMode === "water") activeKinds.push({ kind: "water", alpha: 0.95, col: "#0284C7", glow: "#BAE6FD" });
      for (const np of game2.vfx.networkPulses) {
        if (activeKinds.some((k) => k.kind === np.kind)) continue;
        const a = Math.max(0, 1 - np.t / np.dur);
        activeKinds.push({
          kind: np.kind,
          alpha: a * 0.85,
          col: np.kind === "power" ? "#FACC15" : "#0EA5E9",
          glow: np.kind === "power" ? "#FEF08A" : "#BAE6FD"
        });
      }
      if (!activeKinds.length) return;
      const s = cam.zoom;
      const pp = game2.pendingPlacement;
      const ppDef = pp ? FACILITY_MAP[pp.facilityId] : null;
      const ppValid = pp && ppDef && game2.checkBlueprintPlacement(pp.x, pp.y, pp.facilityId).ok;
      const minGx = vis ? vis.minGx : 0;
      const maxGx = vis ? vis.maxGx : MAX_GRID_SIZE - 1;
      const minGy = vis ? vis.minGy : 0;
      const maxGy = vis ? vis.maxGy : MAX_GRID_SIZE - 1;
      for (const item of activeKinds) {
        const previewSupplies = ppValid && (item.kind === "power" && ppDef.powerGen > 0 || item.kind === "water" && ppDef.waterGen > 0);
        const hasSupply = previewSupplies || (item.kind === "power" ? eng.stats.powerSupply > 0 : eng.stats.waterSupply > 0);
        ctx.save();
        ctx.globalAlpha = item.alpha;
        for (let gy = minGy; gy <= maxGy; gy++) {
          for (let gx = minGx; gx <= maxGx; gx++) {
            const tile = eng.tileAt(gx, gy);
            if (!tile || !tile.building) continue;
            const def = FACILITY_MAP[tile.building.id];
            const [sx, sy] = this.gridToScreen(tile.x, tile.y, cam, H);
            if (def.isRoad) {
              const mask = tile.building.roadMask || 0;
              const dirs = [
                [1, 0, -1],
                [2, 1, 0],
                [4, 0, 1],
                [8, -1, 0]
              ];
              for (const [bit, dx, dy] of dirs) {
                if (!(mask & bit)) continue;
                const [nx, ny] = this.gridToScreen(tile.x + dx * 0.5, tile.y + dy * 0.5, cam, H);
                ctx.strokeStyle = hasSupply ? item.col : "#94A3B8";
                ctx.lineWidth = Math.max(2.5, 4.2 * s);
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(nx, ny);
                ctx.stroke();
                if (hasSupply) {
                  const flow = posMod(t * 2.1 + tile.x * 0.35 + tile.y * 0.25, 1);
                  const fx = sx + (nx - sx) * flow;
                  const fy = sy + (ny - sy) * flow;
                  ctx.fillStyle = item.glow;
                  ctx.beginPath();
                  ctx.arc(fx, fy, Math.max(1.8, 2.5 * s), 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            } else if (hasSupply || item.kind === "power" && (def.powerGen || tile.building.powered) || item.kind === "water" && (def.waterGen || tile.building.watered)) {
              ctx.fillStyle = item.col;
              ctx.beginPath();
              ctx.ellipse(sx, sy + 2 * s, Math.max(0.5, 6.2 * s), Math.max(0.5, 3.2 * s), 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = item.glow;
              ctx.lineWidth = 1.4;
              ctx.stroke();
            }
          }
        }
        ctx.restore();
      }
    }
    _drawSurveyFlag(ctx, gx, gy, cam, H, col = "#EF4444") {
      const [sx, sy] = this.gridToScreen(gx, gy, cam, H);
      const s = cam.zoom;
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.ellipse(sx, sy + 1 * s, Math.max(0.5, 5 * s), Math.max(0.5, 2.5 * s), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy - 28 * s);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 28 * s);
      ctx.lineTo(sx + 15 * s, sy - 22 * s);
      ctx.lineTo(sx, sy - 16 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    // 道路/高速/轨交拖拽预览（天际线电青 3D 蓝图走廊 + 直线/曲线 + 高架/桥墩预览 + 实时长度/倾角/标高/跨河/预算浮标 + 光泽 ✓/✕）
    _drawPendingRoad(ctx, game2, cam, H, t) {
      var _a, _b, _c, _d;
      const pr = game2.pendingRoad;
      if (!pr || !pr.cells.length) return;
      const W = this.W;
      const tw = ISO_TW * cam.zoom;
      const th = ISO_TH * cam.zoom;
      const facId = pr.facilityId || "road";
      const def = FACILITY_MAP[facId] || {};
      const elev = def.supportsElevation ? game2.networkElevation || 0 : 0;
      const liftY = elev > 0 ? 12 * cam.zoom : 0;
      let validCount = 0;
      let totalCost = 0;
      let bridgeCount = 0;
      let crossingCount = 0;
      for (let ci = 0; ci < pr.cells.length; ci++) {
        const c = pr.cells[ci];
        const chk = game2.engine.canBuild(c.x, c.y, facId, { elevation: elev });
        const tileHere = game2.engine.tileAt(c.x, c.y);
        const isConnectAnchor = !chk.ok && pr.cells.length > 1 && (ci === 0 || ci === pr.cells.length - 1) && tileHere && (def.isRoad && tileHere.building && ((_a = FACILITY_MAP[tileHere.building.id]) == null ? void 0 : _a.isRoad) || def.isTrack && (tileHere.building && (((_b = FACILITY_MAP[tileHere.building.id]) == null ? void 0 : _b.trackType) === def.trackType || ((_c = FACILITY_MAP[tileHere.building.id]) == null ? void 0 : _c.isTransitStation)) || tileHere.trackOverlay && ((_d = FACILITY_MAP[tileHere.trackOverlay.id]) == null ? void 0 : _d.trackType) === def.trackType));
        const [sx, sy] = this.gridToScreen(c.x, c.y, cam, H);
        if (chk.ok) {
          validCount += 1;
          totalCost += chk.cost || 0;
          if (chk.isBridge) bridgeCount += 1;
          if (chk.isLevelCrossing) crossingCount += 1;
        }
        if (chk.ok && (liftY > 0 || chk.isBridge)) {
          ctx.strokeStyle = "rgba(186, 230, 253, 0.72)";
          ctx.lineWidth = Math.max(2, 3 * cam.zoom);
          ctx.beginPath();
          ctx.moveTo(sx, sy - liftY);
          ctx.lineTo(sx, sy + (chk.isBridge ? 6 * cam.zoom : 0));
          ctx.stroke();
        }
        isoDiamond(ctx, sx, sy - liftY, tw * 0.96, th * 0.96);
        ctx.fillStyle = chk.ok ? chk.isLevelCrossing ? "rgba(250, 204, 21, 0.44)" : elev < 0 ? "rgba(99, 102, 241, 0.42)" : def.isTrack || def.isHighway ? "rgba(56, 189, 248, 0.38)" : "rgba(74, 222, 128, 0.34)" : isConnectAnchor ? "rgba(56, 189, 248, 0.28)" : "rgba(248, 113, 113, 0.46)";
        ctx.fill();
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = chk.ok && chk.isLevelCrossing ? "#FDE047" : chk.ok || isConnectAnchor ? def.isTrack ? "#7DD3FC" : "#FEF08A" : "#EF4444";
        ctx.lineWidth = 2.1;
        ctx.stroke();
        ctx.restore();
      }
      if (pr.cells.length >= 2) {
        ctx.save();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        pr.cells.forEach((c, idx) => {
          const [px, py] = this.gridToScreen(c.x, c.y, cam, H);
          if (idx === 0) ctx.moveTo(px, py - liftY);
          else ctx.lineTo(px, py - liftY);
        });
        ctx.stroke();
        ctx.restore();
      }
      this._drawSurveyFlag(ctx, pr.start.x, pr.start.y, cam, H, def.isTrack ? "#0EA5E9" : "#EF4444");
      if (pr.end.x !== pr.start.x || pr.end.y !== pr.start.y) {
        this._drawSurveyFlag(ctx, pr.end.x, pr.end.y, cam, H, def.isTrack ? "#38BDF8" : "#EF4444");
      }
      const [ex, ey] = this.gridToScreen(pr.end.x, pr.end.y, cam, H);
      const lenM = pr.cells.length * 16;
      const dx = pr.end.x - pr.start.x;
      const dy = pr.end.y - pr.start.y;
      const angleDeg = dx === 0 && dy === 0 ? 0 : Math.round(Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI);
      const elevLbl = elev > 0 ? `+${elev}m\u9AD8\u67B6` : elev < 0 ? `${elev}m\u96A7\u9053` : "0m\u5730\u9762";
      const modeLbl = game2.networkToolMode === "curve" && dx !== 0 && dy !== 0 ? "\u66F2\u7EBF" : "\u76F4\u7EBF";
      const teleText = `${def.short || "\u9053\u8DEF"} \xB7 ${lenM}m \xB7 ${modeLbl}${angleDeg > 0 ? ` ${angleDeg}\xB0` : ""} \xB7 ${elevLbl}${crossingCount > 0 ? ` \xB7 \u{1F6A7}\u5E73\u4EA4\xD7${crossingCount}` : ""}${bridgeCount > 0 ? ` \xB7 \u{1F309}\xD7${bridgeCount}` : ""} \xB7 $${totalCost}`;
      ctx.save();
      ctx.font = `800 11px ${FONT}`;
      const tipW = Math.min(W - 40, ctx.measureText(teleText).width + 24);
      const tipX = Math.max(16, Math.min(W - tipW - 16, ex - tipW / 2));
      const tipY = Math.max(60, Math.min(H - (this.isLandscape ? 236 : 196), ey - liftY - 68));
      roundRect(ctx, tipX, tipY, tipW, 24, 12);
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.fill();
      ctx.strokeStyle = validCount > 0 ? "#38BDF8" : "#EF4444";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#F8FAFC";
      ctx.fillText(teleText, tipX + tipW / 2, tipY + 12.5, tipW - 14);
      ctx.restore();
      if (!pr.dragging) {
        const bx = Math.max(54, Math.min(W - 52, ex + 64));
        const by = Math.max(tipY + 52, Math.min(H - (this.isLandscape ? 214 : 146), ey - liftY + 2));
        if (validCount > 0) {
          this._drawGlossyConfirmBtn(ctx, bx, by, "#22C55E", "\u2713", "\u786E\u8BA4\u94FA\u8DEF", () => game2.confirmPendingRoad());
          this._confirmBtnRect = { x: bx, y: by };
        }
        this._drawGlossyConfirmBtn(ctx, bx, by + 54, "#EF4444", "\u2715", "\u53D6\u6D88\u94FA\u8DEF", () => game2.cancelPendingRoad());
      }
    }
    _drawGlossyConfirmBtn(ctx, cx, cy, col, sym, label, onClick) {
      const r = 21;
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
      ctx.beginPath();
      ctx.arc(cx, cy + 4, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.26)";
      ctx.beginPath();
      ctx.ellipse(cx, cy - 8, 12, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 22px ${FONT}`;
      ctx.fillText(sym, cx, cy + 1);
      ctx.restore();
      this._addBtn(cx - r, cy - r, r * 2, r * 2, label, onClick);
    }
    _drawCoverageRing(ctx, gx, gy, radius, color, cam, H) {
      const [sx, sy] = this.gridToScreen(gx, gy, cam, H);
      const rx = Math.max(0.5, radius * ISO_TW * cam.zoom * 1.15);
      const ry = Math.max(0.5, radius * ISO_TH * cam.zoom * 1.15);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = `${color}22`;
      ctx.fill();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    // 蓝图 3D 绿/红透明放置立方体 + 黄色角标 + 浮动 ✓/✕ 确认（完全复刻视频 00:19~01:08）
    _drawPendingPlacement(ctx, game2, cam, H, t) {
      const pp = game2.pendingPlacement;
      const eng = game2.engine;
      const def = FACILITY_MAP[pp.facilityId];
      if (!def) return;
      const check = game2.checkBlueprintPlacement(pp.x, pp.y, def.id);
      const [sx, sy] = this.gridToScreen(pp.x, pp.y, cam, H);
      const tw = ISO_TW * cam.zoom;
      const th = ISO_TH * cam.zoom;
      if (def.radius) {
        this._drawCoverageRing(ctx, pp.x, pp.y, def.radius, check.ok ? def.color : "#EF4444", cam, H);
      }
      const boxH = 38 * cam.zoom;
      const fillTop = check.ok ? "rgba(74, 222, 128, 0.32)" : "rgba(248, 113, 113, 0.45)";
      const fillL = check.ok ? "rgba(34, 197, 94, 0.22)" : "rgba(239, 68, 68, 0.38)";
      const fillR = check.ok ? "rgba(22, 163, 74, 0.26)" : "rgba(220, 38, 38, 0.44)";
      isoBox(ctx, sx, sy, tw * 0.98, th * 0.98, boxH, fillTop, fillL, fillR, check.ok ? "#86EFAC" : "#FCA5A5");
      ctx.save();
      ctx.globalAlpha = check.ok ? 0.96 : 0.65;
      this._drawFacility(
        ctx,
        sx,
        sy,
        tw,
        th,
        { id: def.id, level: 1, roadMask: 15, powered: true, watered: true, hasRoad: true, cleanTech: false },
        0,
        t,
        false,
        false,
        pp.x,
        pp.y
      );
      ctx.restore();
      if (check.ok) {
        ctx.fillStyle = "#FACC15";
        const pts = [
          [sx, sy + th + 6],
          [sx, sy - th - 6],
          [sx - tw - 6, sy],
          [sx + tw + 6, sy]
        ];
        for (const [ax, ay] of pts) {
          ctx.beginPath();
          ctx.arc(ax, ay, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const synPreview = check.ok ? eng.previewPlacementSynergies(pp.x, pp.y, def.id) : { tags: [] };
      if (check.ok && synPreview.tags.length) {
        ctx.save();
        for (const tag of synPreview.tags) {
          if (tag.tx !== pp.x || tag.ty !== pp.y) {
            const [nx, ny] = this.gridToScreen(tag.tx, tag.ty, cam, H);
            ctx.setLineDash([5, 4]);
            ctx.strokeStyle = tag.color;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(sx, sy - 10);
            ctx.lineTo(nx, ny - 10);
            ctx.stroke();
            ctx.fillStyle = tag.color;
            ctx.beginPath();
            ctx.arc(nx, ny - 10, 4.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
      const label = check.ok ? `${def.short} -$${check.cost}${check.waterfrontBonus ? " (+45\u{1F4A7})" : ""}` : check.reason;
      ctx.font = `700 11px ${FONT}`;
      const pw = Math.min(204, ctx.measureText(label).width + 20);
      const py = sy - boxH - th - 14;
      roundRect(ctx, sx - pw / 2, py - 11, pw, 22, 11);
      ctx.fillStyle = check.ok ? "rgba(6, 78, 59, 0.92)" : "rgba(153, 27, 27, 0.94)";
      ctx.fill();
      ctx.strokeStyle = check.ok ? "#4ADE80" : "#FCA5A5";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(label, sx, py);
      if (check.ok && synPreview.tags.length) {
        synPreview.tags.slice(0, 2).forEach((tag, idx) => {
          ctx.font = `700 10.5px ${FONT}`;
          const twTag = Math.min(236, ctx.measureText(tag.text).width + 18);
          const ty = py - 26 - idx * 23;
          roundRect(ctx, sx - twTag / 2, ty - 10, twTag, 20, 10);
          ctx.fillStyle = tag.kind === "warn" ? "rgba(120, 53, 15, 0.94)" : "rgba(15, 23, 42, 0.9)";
          ctx.fill();
          ctx.strokeStyle = tag.color;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = "#FFFFFF";
          ctx.fillText(tag.text, sx, ty, twTag - 10);
        });
      }
      if (!pp.dragging) {
        const bx = Math.max(48, Math.min(this.W - 44, sx + tw + 26));
        const by = Math.max(96, Math.min(H - 220, sy - 6));
        if (check.ok) {
          this._drawGlossyConfirmBtn(ctx, bx, by, "#22C55E", "\u2713", "\u786E\u8BA4\u5EFA\u9020", () => game2.confirmPendingPlacement());
          this._confirmBtnRect = { x: bx, y: by };
        }
        this._drawGlossyConfirmBtn(ctx, bx, by + 54, "#EF4444", "\u2715", "\u53D6\u6D88\u5EFA\u9020", () => game2.cancelPendingPlacement());
      }
    }
    // ============ 2. 2.5D 高清精灵建筑绘制 + 天际线专属轨交站点/桥梁/高架轨道绘制 ============
    _drawFacility(ctx, sx, sy, tw, th, b, night, t, isBlueprint = false, isMacroLOD = false, gx = 0, gy = 0) {
      const id = b.id;
      const s = tw / ISO_TW;
      if (id === "road" || id === "avenue" || id === "highway") {
        this._drawRoad(ctx, sx, sy, tw, th, b.roadMask || 0, id, night, isBlueprint, !!b.isBridge, b.elevation || 0, isMacroLOD);
        return;
      }
      if (id === "rail_hub") {
        this._drawRailHub25D(ctx, sx, sy, tw, th, s, night, t, isBlueprint);
        return;
      }
      if (id === "metro_station") {
        this._drawMetroStation25D(ctx, sx, sy, tw, th, s, night, t, isBlueprint);
        return;
      }
      const spKey = resolveBuildingSpriteKey(b);
      const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
      if (sp) {
        ctx.save();
        if (!isMacroLOD) {
          ctx.fillStyle = isBlueprint ? "rgba(30, 64, 120, 0.12)" : "rgba(12, 24, 38, 0.24)";
          ctx.beginPath();
          ctx.ellipse(sx, sy + 2 * s, Math.max(0.5, tw * 0.88), Math.max(0.5, th * 0.82), 0, 0, Math.PI * 2);
          ctx.fill();
        }
        const drawW = tw * 2 * (sp.tileSpan || 1.22);
        const drawH = drawW * (sp.h / sp.w);
        const dx = sx - drawW * sp.anchorX;
        const dy = sy + th * 0.92 - drawH * sp.anchorY;
        if (isBlueprint) ctx.globalAlpha = 0.82;
        ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, dx, dy, drawW, drawH);
        if (night > 0.25 && !isBlueprint && !isMacroLOD && this.assets) {
          const tinted = this.assets.getTintedSheet(sp.sheet, "#0C1A38");
          if (tinted) {
            ctx.save();
            ctx.globalAlpha = Math.min(0.46, night * 0.44);
            ctx.drawImage(tinted, sp.x, sp.y, sp.w, sp.h, dx, dy, drawW, drawH);
            ctx.restore();
          }
        }
        if (!isBlueprint && !isMacroLOD) {
          this._drawBuildingAnimations(ctx, sx, sy, s, drawW, drawH, dy, b, night, t, gx, gy);
        }
        ctx.restore();
        return;
      }
      this._drawFacilityFallback(ctx, sx, sy, tw, th, b, s);
    }
    // 写实建筑风「市中心火车站」2.5D 矢量枢纽（石材广场 + 古典石构候车大厅 + 钢构拱形玻璃站棚 + 站前钟楼山花！）
    _drawRailHub25D(ctx, sx, sy, tw, th, s, night, t, isBlueprint) {
      ctx.save();
      if (isBlueprint) ctx.globalAlpha = 0.85;
      const isNight = night > 0.3;
      ctx.fillStyle = "rgba(12, 24, 38, 0.26)";
      ctx.beginPath();
      ctx.ellipse(sx, sy + 4.5 * s, Math.max(0.5, tw * 1.06), Math.max(0.5, th * 1.04), 0, 0, Math.PI * 2);
      ctx.fill();
      isoBox(
        ctx,
        sx,
        sy + 2.5 * s,
        tw * 0.98,
        th * 0.98,
        4.5 * s,
        lerpColor("#E5E7EB", "#334155", night * 0.65),
        lerpColor("#CBD5E1", "#1E293B", night * 0.65),
        lerpColor("#94A3B8", "#0F172A", night * 0.65)
      );
      ctx.strokeStyle = lerpColor("#64748B", "#334155", night * 0.5);
      ctx.lineWidth = Math.max(1.2, 2.2 * s);
      ctx.beginPath();
      ctx.moveTo(sx - tw * 0.82, sy - th * 0.14);
      ctx.lineTo(sx + tw * 0.82, sy - th * 0.14);
      ctx.stroke();
      const hallBaseY = sy - 2 * s;
      const hallH = 16 * s;
      isoBox(
        ctx,
        sx,
        hallBaseY,
        tw * 0.84,
        th * 0.76,
        hallH,
        lerpColor("#CBD5E1", "#1E293B", night * 0.65),
        lerpColor("#E2DDD2", "#334155", night * 0.68),
        lerpColor("#B8B2A6", "#1E293B", night * 0.68),
        lerpColor("#64748B", "#0F172A", night * 0.5)
      );
      const winCol = isNight ? "#FDE68A" : "#38BDF8";
      const winStroke = isNight ? "#F59E0B" : "#0369A1";
      for (let k = -1; k <= 1; k++) {
        const wxL = sx - tw * 0.56 + k * tw * 0.16;
        const wyL = hallBaseY - 4 * s + k * th * 0.15;
        ctx.fillStyle = winCol;
        ctx.fillRect(wxL - 2.3 * s, wyL - 7.5 * s, 4.6 * s, 7.2 * s);
        ctx.strokeStyle = winStroke;
        ctx.lineWidth = Math.max(0.5, 0.7 * s);
        ctx.strokeRect(wxL - 2.3 * s, wyL - 7.5 * s, 4.6 * s, 7.2 * s);
        const wxR = sx + tw * 0.24 + k * tw * 0.16;
        const wyR = hallBaseY + th * 0.16 - 4 * s - k * th * 0.15;
        ctx.fillStyle = isNight ? "#FEF08A" : "#7DD3FC";
        ctx.fillRect(wxR - 2.3 * s, wyR - 7.5 * s, 4.6 * s, 7.2 * s);
        ctx.strokeStyle = winStroke;
        ctx.strokeRect(wxR - 2.3 * s, wyR - 7.5 * s, 4.6 * s, 7.2 * s);
      }
      const roofY = hallBaseY - hallH;
      const vaultG = ctx.createLinearGradient(sx - tw * 0.7, roofY - 12 * s, sx + tw * 0.7, roofY + 6 * s);
      vaultG.addColorStop(0, isNight ? "#1E3A5F" : "#E0F2FE");
      vaultG.addColorStop(0.5, isNight ? "#0284C7" : "#7DD3FC");
      vaultG.addColorStop(1, isNight ? "#0C4A6E" : "#38BDF8");
      ctx.fillStyle = vaultG;
      ctx.beginPath();
      ctx.moveTo(sx - tw * 0.8, roofY - 1 * s);
      ctx.quadraticCurveTo(sx - tw * 0.12, roofY - th * 1.15 - 10 * s, sx + tw * 0.8, roofY - 1 * s);
      ctx.lineTo(sx, roofY + th * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isNight ? "#38BDF8" : "#1E3A5F";
      ctx.lineWidth = Math.max(0.9, 1.3 * s);
      ctx.stroke();
      ctx.strokeStyle = isNight ? "rgba(186, 230, 253, 0.55)" : "rgba(30, 58, 95, 0.52)";
      ctx.lineWidth = Math.max(0.8, 1.15 * s);
      for (let r = -2; r <= 2; r++) {
        const rx = sx + r * tw * 0.24;
        const ryBase = roofY + Math.abs(r) * th * 0.16;
        ctx.beginPath();
        ctx.moveTo(rx - tw * 0.18, ryBase + th * 0.15);
        ctx.quadraticCurveTo(rx, ryBase - 9.5 * s, rx + tw * 0.18, ryBase - th * 0.08);
        ctx.stroke();
      }
      const gableY = roofY - 5 * s;
      ctx.fillStyle = lerpColor("#F8FAFC", "#334155", night * 0.65);
      ctx.strokeStyle = "#1E3A5F";
      ctx.lineWidth = Math.max(0.8, 1.1 * s);
      ctx.beginPath();
      ctx.moveTo(sx, gableY - 9.5 * s);
      ctx.lineTo(sx + 9.5 * s, gableY + 2 * s);
      ctx.lineTo(sx - 9.5 * s, gableY + 2 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const clockR = Math.max(2.4, 3.8 * s);
      ctx.fillStyle = isNight ? "#FEF9C3" : "#FFFFFF";
      ctx.beginPath();
      ctx.arc(sx, gableY - 2.6 * s, clockR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#D97706";
      ctx.lineWidth = Math.max(0.8, 1.1 * s);
      ctx.stroke();
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = Math.max(0.6, 0.85 * s);
      ctx.beginPath();
      ctx.moveTo(sx, gableY - 2.6 * s);
      ctx.lineTo(sx, gableY - 2.6 * s - clockR * 0.58);
      ctx.moveTo(sx, gableY - 2.6 * s);
      ctx.lineTo(sx + clockR * 0.45, gableY - 2.6 * s + clockR * 0.15);
      ctx.stroke();
      const glow = 0.65 + 0.35 * Math.sin(t * 3.2);
      ctx.strokeStyle = `rgba(254, 240, 138, ${isNight ? 0.92 : 0.35 + glow * 0.25})`;
      ctx.lineWidth = Math.max(1, 1.7 * s);
      ctx.beginPath();
      ctx.moveTo(sx - tw * 0.48, roofY - 6 * s);
      ctx.quadraticCurveTo(sx, roofY - 12 * s, sx + tw * 0.48, roofY - 6 * s);
      ctx.stroke();
      ctx.restore();
    }
    // 现代都市建筑风「轻轨地铁站」2.5D 矢量枢纽（进站广场 + 玻璃扶梯厅 + 抬升屏蔽门站台 + 流线钢肋玻璃雨棚 + 发光 M 标牌！）
    _drawMetroStation25D(ctx, sx, sy, tw, th, s, night, t, isBlueprint) {
      ctx.save();
      if (isBlueprint) ctx.globalAlpha = 0.85;
      const isNight = night > 0.3;
      ctx.fillStyle = "rgba(12, 24, 38, 0.24)";
      ctx.beginPath();
      ctx.ellipse(sx, sy + 4 * s, Math.max(0.5, tw * 0.96), Math.max(0.5, th * 0.92), 0, 0, Math.PI * 2);
      ctx.fill();
      isoBox(
        ctx,
        sx,
        sy + 2 * s,
        tw * 0.9,
        th * 0.88,
        3.2 * s,
        lerpColor("#E2E8F0", "#334155", night * 0.65),
        lerpColor("#94A3B8", "#1E293B", night * 0.65),
        lerpColor("#64748B", "#0F172A", night * 0.65)
      );
      isoBox(
        ctx,
        sx - tw * 0.16,
        sy - 1 * s,
        tw * 0.38,
        th * 0.34,
        9 * s,
        isNight ? "#38BDF8" : "#E0F2FE",
        isNight ? "#0369A1" : "#7DD3FC",
        isNight ? "#0C4A6E" : "#0284C7",
        "#1E293B"
      );
      ctx.fillStyle = lerpColor("#94A3B8", "#475569", night * 0.6);
      ctx.fillRect(sx - tw * 0.42, sy - 11 * s, 4.2 * s, 11 * s);
      ctx.fillRect(sx + tw * 0.3, sy - 11 * s, 4.2 * s, 11 * s);
      const platY = sy - 10 * s;
      isoBox(
        ctx,
        sx,
        platY,
        tw * 0.84,
        th * 0.64,
        4.5 * s,
        lerpColor("#F8FAFC", "#334155", night * 0.62),
        lerpColor("#64748B", "#1E293B", night * 0.62),
        lerpColor("#475569", "#0F172A", night * 0.62),
        "#06B6D4"
      );
      isoBox(
        ctx,
        sx,
        platY - 4.5 * s,
        tw * 0.72,
        th * 0.5,
        5.5 * s,
        isNight ? "#0E7490" : "#CFFAFE",
        isNight ? "#FDE68A" : "#67E8F9",
        isNight ? "#38BDF8" : "#22D3EE",
        "#0891B2"
      );
      const roofY = platY - 10.5 * s;
      const canopyG = ctx.createLinearGradient(sx - tw * 0.75, roofY - 8 * s, sx + tw * 0.75, roofY + 6 * s);
      canopyG.addColorStop(0, isNight ? "#164E63" : "#ECFEFF");
      canopyG.addColorStop(0.5, isNight ? "#06B6D4" : "#67E8F9");
      canopyG.addColorStop(1, isNight ? "#0E7490" : "#22D3EE");
      ctx.fillStyle = canopyG;
      ctx.beginPath();
      ctx.moveTo(sx - tw * 0.8, roofY + 1 * s);
      ctx.quadraticCurveTo(sx, roofY - th * 0.9 - 7 * s, sx + tw * 0.8, roofY + 1 * s);
      ctx.lineTo(sx, roofY + th * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isNight ? "#A5F3FC" : "#0E7490";
      ctx.lineWidth = Math.max(0.9, 1.3 * s);
      ctx.stroke();
      ctx.strokeStyle = isNight ? "rgba(207, 250, 254, 0.55)" : "rgba(14, 116, 144, 0.45)";
      ctx.lineWidth = Math.max(0.75, 1 * s);
      for (let r = -1; r <= 1; r++) {
        const rx = sx + r * tw * 0.28;
        ctx.beginPath();
        ctx.moveTo(rx - tw * 0.14, roofY + th * 0.22);
        ctx.quadraticCurveTo(rx, roofY - 6 * s, rx + tw * 0.14, roofY - th * 0.12);
        ctx.stroke();
      }
      const px = sx + tw * 0.52;
      const py = sy - 1 * s;
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(px - 1.1 * s, py - 15 * s, 2.2 * s, 15 * s);
      const pulse = 0.65 + 0.35 * Math.sin(t * 3.8);
      ctx.fillStyle = isNight ? "#06B6D4" : "#0284C7";
      ctx.beginPath();
      ctx.arc(px, py - 16.5 * s, Math.max(2.6, 4.2 * s), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(236, 254, 255, ${0.7 + pulse * 0.3})`;
      ctx.lineWidth = Math.max(0.8, 1.2 * s);
      ctx.stroke();
      if (s >= 0.65) {
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.font = `900 ${Math.max(5, Math.round(6.2 * s))}px ${FONT}`;
        ctx.fillText("M", px, py - 16.2 * s);
      }
      ctx.restore();
    }
    // 一建筑一风格：每栋建筑专属轻量微动效与暮光暖灯（零外部帧图，60fps 丝滑！）
    _drawBuildingAnimations(ctx, sx, sy, s, drawW, drawH, dy, b, night, t, gx = 0, gy = 0) {
      const id = b.id;
      const phase = posMod(gx * 0.73 + gy * 1.19 + (id ? id.length * 0.41 : 0), Math.PI * 2);
      const safeR = (r) => Math.max(0.5, r);
      if (id === "wind_turbine") {
        const hy = dy + drawH * 0.28;
        ctx.save();
        ctx.translate(sx, hy);
        ctx.rotate(t * 2.4 + phase);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = Math.max(0.6, 1.5 * s);
        for (let i = 0; i < 3; i++) {
          ctx.rotate(Math.PI * 2 / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -11 * s);
          ctx.stroke();
        }
        ctx.restore();
      } else if (id === "solar_plant") {
        const shimmer = posMod(t * 0.65 + phase, 2.6);
        if (shimmer < 0.7) {
          const p = shimmer / 0.7;
          ctx.fillStyle = `rgba(254, 249, 195, ${Math.sin(p * Math.PI) * 0.45})`;
          ctx.beginPath();
          ctx.ellipse(sx + (p - 0.5) * 26 * s, sy - 6 * s, safeR(9 * s), safeR(3.2 * s), -0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (id === "power_plant" || id === "industrial" && !b.cleanTech) {
        const puffCount = b.ecoFilter ? 1 : 2;
        for (let i = 0; i < puffCount; i++) {
          const p = posMod(t * 0.48 + phase + i * 0.5, 1);
          const px = sx - 4 * s + Math.sin(p * 4 + phase) * 5 * s + p * 8 * s;
          const py = dy + drawH * 0.14 - p * 20 * s;
          ctx.fillStyle = `rgba(226, 232, 240, ${(1 - p) * (b.ecoFilter ? 0.25 : 0.42)})`;
          ctx.beginPath();
          ctx.arc(px, py, safeR((3 + p * 4.5) * s), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (id === "industrial" && b.cleanTech) {
        const p = posMod(t * 0.8 + phase, 1);
        ctx.fillStyle = `rgba(52, 211, 153, ${Math.sin(p * Math.PI) * 0.85})`;
        ctx.beginPath();
        ctx.arc(sx + Math.sin(t * 2 + phase) * 10 * s, dy + drawH * 0.35 - p * 12 * s, safeR(2.2 * s), 0, Math.PI * 2);
        ctx.fill();
      } else if (id === "water_tower" || id === "water_pump" || id === "water_plant") {
        const p = posMod(t * 0.75 + phase, 1);
        ctx.strokeStyle = `rgba(125, 211, 252, ${(1 - p) * 0.55})`;
        ctx.lineWidth = Math.max(0.6, 1.3 * s);
        ctx.beginPath();
        ctx.ellipse(sx, sy + 1 * s, safeR((8 + p * 14) * s), safeR((4 + p * 7) * s), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (id === "fusion_dome") {
        const pulse = 0.5 + 0.5 * Math.sin(t * 3.8 + phase);
        ctx.strokeStyle = `rgba(34, 211, 238, ${0.35 + pulse * 0.55})`;
        ctx.lineWidth = Math.max(0.8, 2 * s);
        ctx.beginPath();
        ctx.ellipse(sx - 2 * s, dy + drawH * 0.27, safeR((7 + pulse * 4) * s), safeR((3.4 + pulse * 1.8) * s), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (id === "substation") {
        const blink = 0.4 + 0.6 * Math.sin(t * 5.2 + phase);
        ctx.fillStyle = `rgba(250, 204, 21, ${0.45 + blink * 0.5})`;
        ctx.beginPath();
        ctx.arc(sx - 10 * s, dy + drawH * 0.16, safeR(2 * s), 0, Math.PI * 2);
        ctx.arc(sx + 8 * s, dy + drawH * 0.12, safeR(2 * s), 0, Math.PI * 2);
        ctx.fill();
      } else if (id === "water_park") {
        for (let i = 0; i < 2; i++) {
          const p = posMod(t * 1.35 + phase + i * 0.5, 1);
          ctx.fillStyle = `rgba(125, 211, 252, ${(1 - p) * 0.9})`;
          ctx.beginPath();
          ctx.arc(sx + (i === 0 ? -5 : 6) * s, sy - 6 * s - Math.sin(p * Math.PI) * 10 * s, safeR(2.2 * s), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (id === "aquarium") {
        const shimmer = posMod(t * 0.6 + phase, 2.4);
        if (shimmer < 0.8) {
          const p = shimmer / 0.8;
          ctx.fillStyle = `rgba(186, 230, 253, ${Math.sin(p * Math.PI) * 0.5})`;
          ctx.beginPath();
          ctx.ellipse(sx + (p - 0.5) * 24 * s, dy + drawH * 0.34, safeR(8 * s), safeR(3 * s), -0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (id === "grand_hotel") {
        const g = 0.45 + 0.55 * Math.sin(t * 2.8 + phase);
        ctx.fillStyle = `rgba(253, 224, 71, ${g})`;
        ctx.beginPath();
        ctx.arc(sx, dy + drawH * 0.08, safeR(2.6 * s), 0, Math.PI * 2);
        ctx.fill();
      } else if (id === "park" || id === "central_park") {
        for (let i = 0; i < 3; i++) {
          const p = posMod(t * 0.42 + phase + i * 0.33, 1);
          const px = sx + Math.sin(p * 6 + i * 2) * 14 * s;
          const py = dy + drawH * 0.25 + p * 22 * s;
          ctx.fillStyle = night > 0.35 ? `rgba(167, 243, 208, ${Math.sin(p * Math.PI) * 0.9})` : `rgba(251, 207, 232, ${Math.sin(p * Math.PI) * 0.88})`;
          ctx.beginPath();
          ctx.arc(px, py, safeR(1.9 * s), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (id === "plaza") {
        const p = posMod(t * 1.4 + phase, 1);
        ctx.fillStyle = `rgba(186, 230, 253, ${(1 - p) * 0.85})`;
        ctx.beginPath();
        ctx.arc(sx, sy - 10 * s - Math.sin(p * Math.PI) * 9 * s, safeR(2.2 * s), 0, Math.PI * 2);
        ctx.fill();
      } else if (id === "fire_station" || id === "police_station" || id === "hospital" || id === "tower") {
        const blink = 0.45 + 0.55 * Math.sin(t * 4.5 + phase);
        const col = id === "fire_station" ? "#EF4444" : id === "police_station" ? "#38BDF8" : id === "hospital" ? "#FB7185" : "#FDE047";
        const by = id === "tower" ? dy + 5 * s : dy + drawH * 0.22;
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.45 + blink * 0.55;
        ctx.beginPath();
        ctx.arc(sx, by, safeR((id === "tower" ? 3.2 : 2.3) * s), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if ((id === "stadium" || id === "sports_arena") && night > 0.25) {
        const sway = Math.sin(t * 1.4 + phase) * 14 * s;
        ctx.fillStyle = `rgba(254, 249, 195, ${night * 0.26})`;
        ctx.beginPath();
        ctx.moveTo(sx - 12 * s, dy + drawH * 0.35);
        ctx.lineTo(sx - 24 * s + sway, dy - 18 * s);
        ctx.lineTo(sx - 4 * s + sway, dy - 18 * s);
        ctx.closePath();
        ctx.fill();
      } else if (id === "city_hall") {
        const g = 0.4 + 0.4 * Math.sin(t * 2.5);
        ctx.fillStyle = `rgba(254, 240, 138, ${g})`;
        ctx.beginPath();
        ctx.arc(sx, dy + drawH * 0.12, safeR(2.4 * s), 0, Math.PI * 2);
        ctx.fill();
      }
      if (night > 0.25 && (id === "residential" || id === "villa" || id === "commercial" || id === "grand_hotel" || id === "city_hall")) {
        const glowA = Math.min(0.88, night * 0.9);
        ctx.fillStyle = id === "commercial" ? `rgba(186, 230, 253, ${glowA})` : `rgba(254, 240, 138, ${glowA})`;
        const rows = id === "grand_hotel" ? 5 : b.level >= 3 ? 4 : b.level === 2 ? 2 : 1;
        for (let r = 0; r < rows; r++) {
          const wy = sy - (10 + r * 9) * s;
          ctx.fillRect(sx - 8 * s, wy, 2.8 * s, 2.6 * s);
          ctx.fillRect(sx + 4 * s, wy + 1 * s, 2.8 * s, 2.6 * s);
        }
      }
    }
    _drawFacilityFallback(ctx, sx, sy, tw, th, b, s) {
      const def = FACILITY_MAP[b.id] || { color: "#94A3B8", accent: "#E2E8F0" };
      const lv = b.level || 1;
      const h = (14 + lv * 10) * s;
      isoBox(ctx, sx, sy + 2 * s, tw * 0.68, th * 0.64, h, def.accent || "#F8FAFC", def.color || "#64748B", "#334155");
    }
    _drawRoad(ctx, sx, sy, tw, th, mask, roadKind, night, isBlueprint = false, isBridge = false, elevation = 0, isMacroLOD = false) {
      const s = tw / ISO_TW;
      const isAvenue = roadKind === "avenue" || roadKind === true;
      const isHighway = roadKind === "highway";
      const lift = isBridge ? 4 * s : elevation > 0 ? 8 * s : 0;
      const ry = sy - lift;
      if (isBridge || elevation > 0) {
        ctx.fillStyle = isBlueprint ? "#93C5FD" : "#64748B";
        ctx.fillRect(sx - 3 * s, ry + 2 * s, 6 * s, lift + (isBridge ? 6 * s : 2 * s));
      }
      isoDiamond(ctx, sx, ry, tw * 0.99, th * 0.99);
      ctx.fillStyle = isBlueprint ? "#EFF6FF" : isBridge ? lerpColor("#E2E8F0", "#475569", night * 0.65) : isHighway ? lerpColor("#94A3B8", "#334155", night * 0.68) : lerpColor("#D1D8E0", "#334155", night * 0.68);
      ctx.fill();
      const roadCol = isBlueprint ? "#FFFFFF" : lerpColor(isHighway ? "#1F2937" : isAvenue ? "#374151" : "#3F4A59", "#141B26", night * 0.65);
      const rw = (isHighway ? 18 : isAvenue ? 15.2 : 12.8) * s;
      const dirs = [
        [1, 0.5, -0.5],
        [2, 0.5, 0.5],
        [4, -0.5, 0.5],
        [8, -0.5, -0.5]
      ];
      const segs = [];
      const extSegs = [];
      for (const [bit, dx, dy] of dirs) {
        if (mask & bit) {
          segs.push([sx + dx * tw, ry + dy * th]);
          extSegs.push([sx + dx * tw * 1.18, ry + dy * th * 1.18]);
        }
      }
      ctx.save();
      isoDiamond(ctx, sx, ry, tw + 0.5, th + 0.5);
      ctx.clip();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const strokeRoadPath = (col, width, pts) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = width;
        if (!pts.length) {
          ctx.beginPath();
          ctx.moveTo(sx - tw * 0.35, ry + th * 0.35);
          ctx.lineTo(sx + tw * 0.35, ry - th * 0.35);
          ctx.stroke();
        } else {
          for (const [ex, ey] of pts) {
            ctx.beginPath();
            ctx.moveTo(sx, ry);
            ctx.lineTo(ex, ey);
            ctx.stroke();
          }
        }
      };
      if (!isBlueprint && !isMacroLOD) {
        strokeRoadPath(lerpColor("#94A3B8", "#1E293B", night * 0.62), rw + 2 * s, extSegs);
      }
      strokeRoadPath(roadCol, rw, extSegs);
      if (!isMacroLOD) {
        if (!isBlueprint && !isHighway && segs.length >= 3) {
          ctx.save();
          ctx.strokeStyle = lerpColor("#F8FAFC", "#94A3B8", night * 0.45);
          ctx.lineWidth = Math.max(1, 1.3 * s);
          ctx.lineCap = "butt";
          for (const [ex, ey] of segs) {
            const vx = ex - sx;
            const vy = ey - ry;
            const L = Math.hypot(vx, vy);
            if (L < 4) continue;
            const fx = vx / L;
            const fy = vy / L;
            const px = -fy;
            const py = fx;
            const d0 = L * 0.56;
            const d1 = L * 0.78;
            for (let k = -1.5; k <= 1.5; k += 1) {
              const lat = k * rw * 0.2;
              ctx.beginPath();
              ctx.moveTo(sx + fx * d0 + px * lat, ry + fy * d0 + py * lat);
              ctx.lineTo(sx + fx * d1 + px * lat, ry + fy * d1 + py * lat);
              ctx.stroke();
            }
          }
          ctx.restore();
        }
        ctx.save();
        ctx.strokeStyle = isBlueprint ? "#93C5FD" : isHighway ? "#F59E0B" : isAvenue ? "#34D399" : "rgba(255,255,255,0.78)";
        ctx.lineWidth = (isHighway ? 2.4 : isAvenue ? 2.2 : 1.25) * s;
        const linePts = isAvenue || isHighway ? extSegs : segs;
        if (!isAvenue && !isHighway) ctx.setLineDash([3.5 * s, 3.5 * s]);
        for (const [ex, ey] of linePts) {
          ctx.beginPath();
          ctx.moveTo(sx, ry);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
      if (isBridge && !isMacroLOD) {
        const bridgeEdges = [
          [1, sx, ry - th * 0.99, sx + tw * 0.99, ry],
          [2, sx + tw * 0.99, ry, sx, ry + th * 0.99],
          [4, sx, ry + th * 0.99, sx - tw * 0.99, ry],
          [8, sx - tw * 0.99, ry, sx, ry - th * 0.99]
        ];
        ctx.save();
        ctx.strokeStyle = isHighway ? "#F97316" : lerpColor("#CBD5E1", "#64748B", night * 0.65);
        ctx.lineWidth = Math.max(1.2, 1.8 * s);
        ctx.lineCap = "round";
        for (const [bit, x0, y0, x1, y1] of bridgeEdges) {
          if (mask & bit) continue;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    // 绘制清晰写实的双向电气化铁路与高架/地下地铁轻轨（碎石道砟 + 真实垂直枕木 + 平行双股亮钢轨 + 接触网门架 + 钢桁跨河铁路桥！）
    _drawTrack(ctx, sx, sy, tw, th, obj, def, overWater, night, isBlueprint, bpMode, gx = 0, gy = 0, isMacroLOD = false) {
      const s = tw / ISO_TW;
      const isMetro = def.trackType === "metro";
      const elev = obj.elevation || 0;
      const isTunnel = elev < 0;
      const isElevated = elev > 0;
      const lift = isElevated ? 12 * s : overWater ? 5.5 * s : 0;
      const ry = sy - lift;
      const mask = obj.trackMask || 0;
      ctx.save();
      if (isTunnel) {
        const showVivid = bpMode === "underground" || bpMode === "transit";
        ctx.globalAlpha = showVivid ? 0.94 : 0.36;
      }
      const dirs = [
        [1, 0.5, -0.5],
        [2, 0.5, 0.5],
        [4, -0.5, 0.5],
        [8, -0.5, -0.5]
      ];
      const segs = [];
      const extSegs = [];
      for (const [bit, dx, dy] of dirs) {
        if (mask & bit) {
          segs.push([sx + dx * tw, ry + dy * th]);
          extSegs.push([sx + dx * tw * 1.14, ry + dy * th * 1.14]);
        }
      }
      if (!segs.length) {
        segs.push([sx - tw * 0.44, ry + th * 0.44], [sx + tw * 0.44, ry - th * 0.44]);
        extSegs.push([sx - tw * 0.46, ry + th * 0.46], [sx + tw * 0.46, ry - th * 0.46]);
      }
      if (isElevated && !isTunnel) {
        ctx.strokeStyle = "rgba(12, 24, 38, 0.24)";
        ctx.lineWidth = Math.max(3, (isMetro ? 11.5 : 13) * s);
        ctx.lineCap = "round";
        for (const [ex, ey] of segs) {
          ctx.beginPath();
          ctx.moveTo(sx, sy + 1 * s);
          ctx.lineTo(ex, ey + lift + 1 * s);
          ctx.stroke();
        }
      }
      if ((isElevated || overWater) && !isTunnel) {
        const pierCol = isBlueprint ? "#93C5FD" : lerpColor("#94A3B8", "#475569", night * 0.65);
        const pierDark = isBlueprint ? "#60A5FA" : lerpColor("#64748B", "#334155", night * 0.65);
        const pierH = lift + (overWater ? 6 * s : 1.5 * s);
        ctx.fillStyle = pierCol;
        ctx.fillRect(sx - 2.6 * s, ry + 2.2 * s, 5.2 * s, pierH);
        ctx.fillStyle = pierDark;
        ctx.fillRect(sx + 0.4 * s, ry + 2.2 * s, 2.2 * s, pierH);
        ctx.fillStyle = pierCol;
        ctx.fillRect(sx - 4.8 * s, ry + 1.8 * s, 9.6 * s, 2.2 * s);
        ctx.fillStyle = pierDark;
        ctx.fillRect(sx - 4.2 * s, sy + 1 * s, 8.4 * s, 2.6 * s);
      }
      ctx.save();
      isoDiamond(ctx, sx, ry, tw + 0.8, th + 0.8);
      ctx.clip();
      ctx.lineCap = "butt";
      ctx.lineJoin = "round";
      const strokeArms = (pts, col, lw, cap = "round") => {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.lineCap = cap;
        for (const [ex, ey] of pts) {
          ctx.beginPath();
          ctx.moveTo(sx, ry);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      };
      if (isTunnel) {
        strokeArms(extSegs, "#0F172A", Math.max(4, 13 * s));
        strokeArms(extSegs, isMetro ? "#22D3EE" : "#60A5FA", Math.max(2.5, 9.5 * s));
        strokeArms(extSegs, "#0C1A30", Math.max(1.8, 6.2 * s));
      } else if (isMetro) {
        const deckOuter = isBlueprint ? "#93C5FD" : lerpColor(isElevated || overWater ? "#E2E8F0" : "#CBD5E1", "#475569", night * 0.65);
        const deckTrim = isBlueprint ? "#38BDF8" : lerpColor("#06B6D4", "#0891B2", night * 0.45);
        const deckBed = isBlueprint ? "#EFF6FF" : lerpColor("#526273", "#1E293B", night * 0.65);
        strokeArms(extSegs, lerpColor("#64748B", "#1E293B", night * 0.65), Math.max(4, 14.5 * s));
        strokeArms(extSegs, deckOuter, Math.max(3.5, 13 * s));
        strokeArms(extSegs, deckTrim, Math.max(3, 10.6 * s));
        strokeArms(extSegs, deckBed, Math.max(2.2, 8.6 * s));
      } else {
        const edgeBallast = isBlueprint ? "#93C5FD" : overWater || isElevated ? lerpColor("#64748B", "#334155", night * 0.65) : lerpColor("#7D756A", "#2B303A", night * 0.68);
        const ballastCol = isBlueprint ? "#DBEAFE" : overWater || isElevated ? lerpColor("#CBD5E1", "#475569", night * 0.65) : lerpColor("#C2B9AC", "#424954", night * 0.68);
        const innerBedCol = isBlueprint ? "#EFF6FF" : overWater || isElevated ? lerpColor("#94A3B8", "#334155", night * 0.65) : lerpColor("#A79E90", "#373E49", night * 0.68);
        strokeArms(extSegs, edgeBallast, Math.max(4.5, 16.5 * s));
        strokeArms(extSegs, ballastCol, Math.max(3.8, 14.2 * s));
        strokeArms(extSegs, innerBedCol, Math.max(3, 10.6 * s));
      }
      const railOff = (isMetro ? 2.65 : 3.25) * s;
      const tieHalf = (isMetro ? 4 : 5.3) * s;
      const tieStep = Math.max(2.5, (isMetro ? 3.9 : 3.35) * s);
      const tieCol = isTunnel ? "rgba(125, 211, 252, 0.5)" : isMetro ? lerpColor("#94A3B8", "#334155", night * 0.6) : overWater || isElevated ? lerpColor("#64748B", "#1E293B", night * 0.6) : lerpColor("#5C402D", "#271E18", night * 0.65);
      const tieHi = isMetro ? lerpColor("#CBD5E1", "#475569", night * 0.6) : lerpColor("#7D5A3E", "#3A2C23", night * 0.65);
      const railCol = isTunnel ? "#E0F2FE" : isBlueprint ? "#1D4ED8" : lerpColor("#F8FAFC", "#CBD5E1", night * 0.45);
      const railShadow = isTunnel ? "rgba(6, 182, 212, 0.5)" : "rgba(15, 23, 42, 0.62)";
      if (!isMacroLOD) {
        ctx.lineCap = "butt";
        for (const [ex, ey] of extSegs) {
          const vx = ex - sx;
          const vy = ey - ry;
          const L = Math.hypot(vx, vy);
          if (L < 2) continue;
          const fx = vx / L;
          const fy = vy / L;
          const px = -fy;
          const py = fx;
          const steps = Math.max(2, Math.floor(L / tieStep));
          for (let k = 0; k <= steps; k++) {
            const d = k * tieStep;
            if (d > L) break;
            const cx = sx + fx * d;
            const cy = ry + fy * d;
            ctx.strokeStyle = tieCol;
            ctx.lineWidth = Math.max(1, (isMetro ? 1.35 : 1.75) * s);
            ctx.beginPath();
            ctx.moveTo(cx - px * tieHalf, cy - py * tieHalf);
            ctx.lineTo(cx + px * tieHalf, cy + py * tieHalf);
            ctx.stroke();
            if (!isTunnel && s >= 0.75) {
              ctx.strokeStyle = tieHi;
              ctx.lineWidth = Math.max(0.5, 0.65 * s);
              ctx.beginPath();
              ctx.moveTo(cx - px * (tieHalf - 0.5 * s), cy - py * (tieHalf - 0.5 * s) - 0.45 * s);
              ctx.lineTo(cx + px * (tieHalf - 0.5 * s), cy + py * (tieHalf - 0.5 * s) - 0.45 * s);
              ctx.stroke();
            }
          }
        }
        ctx.lineCap = "round";
        for (const [ex, ey] of extSegs) {
          const vx = ex - sx;
          const vy = ey - ry;
          const L = Math.hypot(vx, vy);
          if (L < 2) continue;
          const px = -vy / L;
          const py = vx / L;
          for (const side of [-1, 1]) {
            const ox = px * railOff * side;
            const oy = py * railOff * side;
            ctx.strokeStyle = railShadow;
            ctx.lineWidth = Math.max(1.1, 1.75 * s);
            ctx.beginPath();
            ctx.moveTo(sx + ox, ry + oy + 0.55 * s);
            ctx.lineTo(ex + ox, ey + oy + 0.55 * s);
            ctx.stroke();
            ctx.strokeStyle = railCol;
            ctx.lineWidth = Math.max(0.85, 1.2 * s);
            ctx.beginPath();
            ctx.moveTo(sx + ox, ry + oy);
            ctx.lineTo(ex + ox, ey + oy);
            ctx.stroke();
          }
          if (isMetro && !isTunnel) {
            ctx.strokeStyle = night > 0.35 ? "#67E8F9" : "#22D3EE";
            ctx.lineWidth = Math.max(0.7, 1 * s);
            ctx.beginPath();
            ctx.moveTo(sx, ry);
            ctx.lineTo(ex, ey);
            ctx.stroke();
          }
        }
        if (segs.length >= 3) {
          ctx.strokeStyle = railCol;
          ctx.lineWidth = Math.max(0.85, 1.15 * s);
          isoDiamond(ctx, sx, ry, railOff * 1.65, railOff * 0.95);
          ctx.stroke();
        }
      } else {
        strokeArms(extSegs, isMetro ? "#22D3EE" : "#F1F5F9", Math.max(1.3, 2.2 * s));
      }
      ctx.restore();
      if (overWater && !isTunnel && !isMacroLOD) {
        const archCol = isMetro ? "#38BDF8" : lerpColor("#E2E8F0", "#94A3B8", night * 0.45);
        const archDark = isMetro ? "#0284C7" : lerpColor("#475569", "#1E293B", night * 0.55);
        for (const sideOff of [-3.2 * s, 3.2 * s]) {
          ctx.strokeStyle = archDark;
          ctx.lineWidth = Math.max(1.4, 2.2 * s);
          ctx.beginPath();
          ctx.arc(sx, ry + sideOff - 0.5 * s, Math.max(0.5, 11.5 * s), Math.PI, 0);
          ctx.stroke();
          ctx.strokeStyle = archCol;
          ctx.lineWidth = Math.max(0.95, 1.45 * s);
          ctx.beginPath();
          ctx.arc(sx, ry + sideOff - 1.2 * s, Math.max(0.5, 11.5 * s), Math.PI, 0);
          ctx.stroke();
          ctx.lineWidth = Math.max(0.6, 0.85 * s);
          for (const frac of [-0.55, 0, 0.55]) {
            const ux = frac * 11.5 * s;
            const uy = Math.sqrt(Math.max(0, 1 - frac * frac)) * 11.5 * s;
            ctx.beginPath();
            ctx.moveTo(sx + ux, ry + sideOff - 1.2 * s);
            ctx.lineTo(sx + ux, ry + sideOff - 1.2 * s - uy);
            ctx.stroke();
          }
        }
      }
      if (!isMetro && !isTunnel && !overWater && !isMacroLOD && s >= 0.65 && (gx + gy) % 3 === 0) {
        const poleCol = lerpColor("#64748B", "#334155", night * 0.5);
        const px = sx - 8.5 * s;
        const py = ry - 2.2 * s;
        ctx.strokeStyle = poleCol;
        ctx.lineWidth = Math.max(0.9, 1.25 * s);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, py - 11.5 * s);
        ctx.moveTo(px, py - 10.2 * s);
        ctx.lineTo(px + 9.5 * s, py - 11 * s);
        ctx.moveTo(px, py - 7.5 * s);
        ctx.lineTo(px + 7.2 * s, py - 10.6 * s);
        ctx.stroke();
        ctx.fillStyle = night > 0.35 ? "#38BDF8" : "#CBD5E1";
        ctx.beginPath();
        ctx.arc(px + 9.2 * s, py - 10.9 * s, Math.max(0.6, 1 * s), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // 绘制公铁平交道口（齐平混凝土道口护板 + 平行双股嵌装钢轨 + 黄色安全边线 + 公路白色停止线 + 列车联动红白栏杆与双闪警示红灯！）
    _drawLevelCrossing(ctx, sx, sy, tw, th, trackObj, trackDef, roadObj, eng, overWater, night, isBlueprint, bpMode, gx = 0, gy = 0, t = 0, isMacroLOD = false) {
      const s = tw / ISO_TW;
      const isMetro = trackDef.trackType === "metro";
      const lift = overWater ? 4 * s : 0;
      const ry = sy - lift;
      const trackMask = trackObj.trackMask || 0;
      const roadMask = roadObj.roadMask || 0;
      const dirs = [
        [1, 0.5, -0.5],
        [2, 0.5, 0.5],
        [4, -0.5, 0.5],
        [8, -0.5, -0.5]
      ];
      const tSegs = [];
      const tExtSegs = [];
      const roadApproachDirs = [];
      for (const [bit, dx, dy] of dirs) {
        if (trackMask & bit) {
          tSegs.push([sx + dx * tw, ry + dy * th]);
          tExtSegs.push([sx + dx * tw * 1.14, ry + dy * th * 1.14]);
        } else if (roadMask & bit) {
          roadApproachDirs.push([bit, dx, dy]);
        }
      }
      if (!tSegs.length) {
        tSegs.push([sx - tw * 0.44, ry + th * 0.44], [sx + tw * 0.44, ry - th * 0.44]);
        tExtSegs.push([sx - tw * 0.46, ry + th * 0.46], [sx + tw * 0.46, ry - th * 0.46]);
      }
      if (!roadApproachDirs.length) {
        const hasNS = (trackMask & 5) !== 0;
        if (hasNS) {
          roadApproachDirs.push([2, 0.5, 0.5], [8, -0.5, -0.5]);
        } else {
          roadApproachDirs.push([1, 0.5, -0.5], [4, -0.5, 0.5]);
        }
      }
      ctx.save();
      ctx.save();
      isoDiamond(ctx, sx, ry, tw + 0.8, th + 0.8);
      ctx.clip();
      ctx.lineJoin = "round";
      const strokeArms = (pts, col, lw, cap = "round") => {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.lineCap = cap;
        for (const [ex, ey] of pts) {
          ctx.beginPath();
          ctx.moveTo(sx, ry);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      };
      const apronOuter = isBlueprint ? "#93C5FD" : lerpColor("#64748B", "#1E293B", night * 0.65);
      const apronDeck = isBlueprint ? "#DBEAFE" : lerpColor(isMetro ? "#94A3B8" : "#A8A29E", "#334155", night * 0.65);
      const apronCenter = isBlueprint ? "#EFF6FF" : lerpColor(isMetro ? "#64748B" : "#78716C", "#1E293B", night * 0.65);
      strokeArms(tExtSegs, apronOuter, Math.max(3.6, 12.6 * s));
      strokeArms(tExtSegs, apronDeck, Math.max(3, 10.6 * s));
      strokeArms(tExtSegs, apronCenter, Math.max(2, 6.2 * s));
      const railOff = (isMetro ? 2.65 : 3.25) * s;
      const railCol = isBlueprint ? "#1D4ED8" : lerpColor("#F8FAFC", "#CBD5E1", night * 0.45);
      const grooveCol = "rgba(15, 23, 42, 0.78)";
      if (!isMacroLOD) {
        ctx.lineCap = "butt";
        const seamStep = Math.max(3, 4.4 * s);
        const seamHalf = 4.9 * s;
        const warnOff = 5.9 * s;
        for (const [ex, ey] of tExtSegs) {
          const vx = ex - sx;
          const vy = ey - ry;
          const L = Math.hypot(vx, vy);
          if (L < 2) continue;
          const fx = vx / L;
          const fy = vy / L;
          const px = -fy;
          const py = fx;
          if (!isBlueprint) {
            ctx.strokeStyle = lerpColor("#475569", "#1E293B", night * 0.65);
            ctx.lineWidth = Math.max(0.6, 0.85 * s);
            const steps = Math.max(1, Math.floor(L / seamStep));
            for (let k = 1; k <= steps; k++) {
              const d = k * seamStep;
              if (d > L) break;
              const cx = sx + fx * d;
              const cy = ry + fy * d;
              ctx.beginPath();
              ctx.moveTo(cx - px * seamHalf, cy - py * seamHalf);
              ctx.lineTo(cx + px * seamHalf, cy + py * seamHalf);
              ctx.stroke();
            }
            ctx.save();
            ctx.strokeStyle = lerpColor("#FACC15", "#CA8A04", night * 0.55);
            ctx.lineWidth = Math.max(0.85, 1.15 * s);
            ctx.setLineDash([2.8 * s, 2 * s]);
            for (const side of [-1, 1]) {
              const ox = px * warnOff * side;
              const oy = py * warnOff * side;
              ctx.beginPath();
              ctx.moveTo(sx + ox, ry + oy);
              ctx.lineTo(ex + ox, ey + oy);
              ctx.stroke();
            }
            ctx.restore();
          }
        }
        if (!isBlueprint) {
          const stopHalf = (roadObj.id === "highway" ? 9.4 : roadObj.id === "avenue" ? 7.8 : 6.6) * s;
          ctx.strokeStyle = lerpColor("#F8FAFC", "#94A3B8", night * 0.45);
          ctx.lineWidth = Math.max(1, 1.55 * s);
          ctx.lineCap = "butt";
          for (const [, rdx, rdy] of roadApproachDirs) {
            const vx = rdx * tw;
            const vy = rdy * th;
            const L = Math.hypot(vx, vy);
            if (L < 4) continue;
            const fx = vx / L;
            const fy = vy / L;
            const cvx = -rdy * tw;
            const cvy = rdx * th;
            const cL = Math.hypot(cvx, cvy) || 1;
            const cx = cvx / cL;
            const cy = cvy / cL;
            const stopDist = L * 0.64;
            const bx = sx + fx * stopDist;
            const by = ry + fy * stopDist;
            ctx.beginPath();
            ctx.moveTo(bx - cx * stopHalf, by - cy * stopHalf);
            ctx.lineTo(bx + cx * stopHalf, by + cy * stopHalf);
            ctx.stroke();
          }
        }
        ctx.lineCap = "round";
        for (const [ex, ey] of tExtSegs) {
          const vx = ex - sx;
          const vy = ey - ry;
          const L = Math.hypot(vx, vy);
          if (L < 2) continue;
          const px = -vy / L;
          const py = vx / L;
          for (const side of [-1, 1]) {
            const ox = px * railOff * side;
            const oy = py * railOff * side;
            ctx.strokeStyle = grooveCol;
            ctx.lineWidth = Math.max(1.3, 2 * s);
            ctx.beginPath();
            ctx.moveTo(sx + ox, ry + oy + 0.4 * s);
            ctx.lineTo(ex + ox, ey + oy + 0.4 * s);
            ctx.stroke();
            ctx.strokeStyle = railCol;
            ctx.lineWidth = Math.max(0.85, 1.25 * s);
            ctx.beginPath();
            ctx.moveTo(sx + ox, ry + oy);
            ctx.lineTo(ex + ox, ey + oy);
            ctx.stroke();
          }
          if (isMetro) {
            ctx.strokeStyle = night > 0.35 ? "#67E8F9" : "#22D3EE";
            ctx.lineWidth = Math.max(0.65, 0.9 * s);
            ctx.beginPath();
            ctx.moveTo(sx, ry);
            ctx.lineTo(ex, ey);
            ctx.stroke();
          }
        }
        if (tSegs.length >= 3) {
          ctx.strokeStyle = railCol;
          ctx.lineWidth = Math.max(0.85, 1.15 * s);
          isoDiamond(ctx, sx, ry, railOff * 1.65, railOff * 0.95);
          ctx.stroke();
        }
      } else {
        strokeArms(tExtSegs, isMetro ? "#22D3EE" : "#F8FAFC", Math.max(1.3, 2.2 * s));
      }
      ctx.restore();
      if (!overWater && !isMacroLOD && !isBlueprint && s >= 0.48) {
        const trainNear = !!(eng._hasGroundTrainNear && eng._hasGroundTrainNear(gx, gy, 2.35));
        const flashA = trainNear && Math.sin(t * 14) >= 0;
        const flashB = trainNear && !flashA;
        const postDirs = roadApproachDirs.slice(0, 2);
        for (const [, rdx, rdy] of postDirs) {
          const vx = rdx * tw;
          const vy = rdy * th;
          const L = Math.hypot(vx, vy);
          if (L < 4) continue;
          const fx = vx / L;
          const fy = vy / L;
          const cvx = -rdy * tw;
          const cvy = rdx * th;
          const cL = Math.hypot(cvx, cvy) || 1;
          const cx = cvx / cL;
          const cy = cvy / cL;
          const postX = sx + fx * (L * 0.62) - cx * (7.8 * s);
          const postY = ry + fy * (L * 0.62) - cy * (7.8 * s);
          const pivotY = postY - 3.6 * s;
          ctx.fillStyle = "#334155";
          ctx.beginPath();
          ctx.ellipse(postX, postY + 0.4 * s, Math.max(1, 1.8 * s), Math.max(0.6, 1 * s), 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = lerpColor("#E2E8F0", "#94A3B8", night * 0.45);
          ctx.lineWidth = Math.max(1.1, 1.45 * s);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(postX, postY);
          ctx.lineTo(postX, postY - 10.6 * s);
          ctx.stroke();
          const armLen = (trainNear ? 15.2 : 10) * s;
          const dirX = trainNear ? cx : cx * 0.28;
          const dirY = trainNear ? cy : cy * 0.28 - 0.96;
          const norm = Math.hypot(dirX, dirY) || 1;
          const ax = dirX / norm;
          const ay = dirY / norm;
          const segCount = 4;
          ctx.lineWidth = Math.max(1.35, 1.85 * s);
          ctx.lineCap = "butt";
          for (let k = 0; k < segCount; k++) {
            const d0 = k / segCount * armLen;
            const d1 = (k + 1) / segCount * armLen;
            ctx.strokeStyle = k % 2 === 0 ? "#EF4444" : "#F8FAFC";
            ctx.beginPath();
            ctx.moveTo(postX + ax * d0, pivotY + ay * d0);
            ctx.lineTo(postX + ax * d1, pivotY + ay * d1);
            ctx.stroke();
          }
          if (trainNear) {
            ctx.fillStyle = "#FF3B30";
            ctx.beginPath();
            ctx.arc(postX + ax * (armLen * 0.65), pivotY + ay * (armLen * 0.65), Math.max(0.8, 1.15 * s), 0, Math.PI * 2);
            ctx.fill();
          }
          const crossY = postY - 9.4 * s;
          const xr = 2 * s;
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = Math.max(0.85, 1.1 * s);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(postX - xr, crossY - xr * 0.72);
          ctx.lineTo(postX + xr, crossY + xr * 0.72);
          ctx.moveTo(postX + xr, crossY - xr * 0.72);
          ctx.lineTo(postX - xr, crossY + xr * 0.72);
          ctx.stroke();
          const lampY = postY - 6.8 * s;
          const lampGap = 1.65 * s;
          const lamps = [
            [postX - lampGap, lampY, flashA],
            [postX + lampGap, lampY, flashB]
          ];
          for (const [lx, ly, lit] of lamps) {
            if (lit) {
              ctx.fillStyle = "rgba(239, 68, 68, 0.42)";
              ctx.beginPath();
              ctx.arc(lx, ly, Math.max(1.8, 2.7 * s), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = lit ? "#FF4D4F" : "#7F1D1D";
            ctx.beginPath();
            ctx.arc(lx, ly, Math.max(0.75, 1.05 * s), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }
    _getTileRoadLift(tile) {
      if (!tile || !tile.building) return 0;
      if (tile.terrain === "water" || tile.building.isBridge) return 4;
      if ((tile.building.elevation || 0) > 0) return 8;
      return 0;
    }
    _collectVisibleTrafficBuckets(eng, vis, minS, maxS, isMacroLOD) {
      var _a, _b;
      const groundBuckets = /* @__PURE__ */ new Map();
      const elevatedRoadBuckets = /* @__PURE__ */ new Map();
      const elevatedBuckets = /* @__PURE__ */ new Map();
      const pushBucket = (map, key, item) => {
        const k = Math.max(minS, Math.min(maxS, key));
        let arr = map.get(k);
        if (!arr) {
          arr = [];
          map.set(k, arr);
        }
        arr.push(item);
      };
      for (const car of eng.cars || []) {
        const rx = (_a = car.renderX) != null ? _a : car.x;
        const ry = (_b = car.renderY) != null ? _b : car.y;
        if (rx < vis.minGx - 1 || rx > vis.maxGx + 1 || ry < vis.minGy - 1 || ry > vis.maxGy + 1) continue;
        const bucketS = Math.floor(car.x + car.y + 0.35);
        const l0 = this._getTileRoadLift(eng.tileAt(car.fromX, car.fromY));
        const l1 = this._getTileRoadLift(eng.tileAt(car.toX, car.toY));
        const targetMap = l0 > 4 || l1 > 4 ? elevatedRoadBuckets : groundBuckets;
        pushBucket(targetMap, bucketS, { type: "car", ref: car, depth: rx + ry });
      }
      if (!isMacroLOD) {
        for (const wk of eng.walkers || []) {
          if (wk.x < vis.minGx - 1 || wk.x > vis.maxGx + 1 || wk.y < vis.minGy - 1 || wk.y > vis.maxGy + 1) continue;
          let bucketS;
          if (wk.mode === "park") {
            bucketS = Math.max((wk.ax || 0) + (wk.ay || 0), Math.floor(wk.x + wk.y));
          } else {
            const bx = wk.fromX + (wk.toX - wk.fromX) * wk.t;
            const by = wk.fromY + (wk.toY - wk.fromY) * wk.t;
            bucketS = Math.floor(bx + by + 0.35);
          }
          pushBucket(groundBuckets, bucketS, { type: "walker", ref: wk, depth: wk.x + wk.y });
        }
      }
      const collectTrains = (list, isMetro) => {
        for (const tr of list || []) {
          if (tr.x < vis.minGx - 1 || tr.x > vis.maxGx + 1 || tr.y < vis.minGy - 1 || tr.y > vis.maxGy + 1) continue;
          const elev = eng._getTrackElevation ? eng._getTrackElevation(Math.round(tr.x), Math.round(tr.y), tr.trackType) : isMetro ? 10 : 0;
          if (elev < 0) continue;
          const bucketS = Math.floor(tr.x + tr.y + 0.35);
          if (elev > 0) {
            pushBucket(elevatedBuckets, bucketS, { type: "train", ref: tr, lift: 12, isMetro, depth: tr.x + tr.y + 0.2 });
          } else {
            const tile = eng.tileAt(Math.round(tr.x), Math.round(tr.y));
            const lift = tile && tile.terrain === "water" ? 5 : 0;
            pushBucket(groundBuckets, bucketS, { type: "train", ref: tr, lift, isMetro, depth: tr.x + tr.y + 0.08 });
          }
        }
      };
      collectTrains(eng.trains, false);
      collectTrains(eng.metros, true);
      return { groundBuckets, elevatedRoadBuckets, elevatedBuckets };
    }
    _drawUndergroundTrains(ctx, eng, cam, H, night = 0, bpMode = "normal", isMacroLOD = false) {
      const showVivid = bpMode === "underground" || bpMode === "transit";
      ctx.save();
      ctx.globalAlpha = showVivid ? 0.96 : 0.42;
      const drawList = (list, isMetro) => {
        for (const tr of list || []) {
          const elev = eng._getTrackElevation ? eng._getTrackElevation(Math.round(tr.x), Math.round(tr.y), tr.trackType) : 0;
          if (elev >= 0) continue;
          this._drawIsoTrain(ctx, eng, tr, 0, isMetro, cam, H, night, isMacroLOD);
        }
      };
      drawList(eng.trains, false);
      drawList(eng.metros, true);
      ctx.restore();
    }
    _drawHighwayVehicles(ctx, eng, cam, H, night, isMacroLOD, dimmed = false) {
      const s = cam.zoom;
      const tw = ISO_TW * s;
      const th = ISO_TH * s;
      const W = this.W;
      ctx.save();
      if (dimmed) ctx.globalAlpha = 0.45;
      for (const hw of eng.highwayCars || []) {
        const gx = hw.lane > 0 ? -1.55 : -2.15;
        const [sx, sy] = this.gridToScreen(gx, hw.pos, cam, H, W);
        if (sx < -36 || sx > W + 36 || sy < -36 || sy > H + 36) continue;
        this._drawIsoVehicle(ctx, sx, sy, tw, th, s, hw, 0, hw.dir, night, isMacroLOD);
      }
      ctx.restore();
    }
    _drawCityCar(ctx, eng, car, cam, H, tw, th, night, isMacroLOD) {
      var _a, _b, _c, _d, _e, _f;
      const s = cam.zoom;
      const W = this.W;
      const rx = (_a = car.renderX) != null ? _a : car.x;
      const ry = (_b = car.renderY) != null ? _b : car.y;
      const [sx, sy] = this.gridToScreen(rx, ry, cam, H, W);
      if (sx < -36 || sx > W + 36 || sy < -36 || sy > H + 36) return;
      const l0 = this._getTileRoadLift(eng.tileAt(car.fromX, car.fromY));
      const l1 = this._getTileRoadLift(eng.tileAt(car.toX, car.toY));
      const lift = (l0 + (l1 - l0) * (car.t || 0)) * s;
      const fx = (_d = (_c = car.visDx) != null ? _c : car.dx) != null ? _d : car.toX - car.fromX;
      const fy = (_f = (_e = car.visDy) != null ? _e : car.dy) != null ? _f : car.toY - car.fromY;
      this._drawIsoVehicle(ctx, sx, sy - lift, tw, th, s, car, fx, fy, night, isMacroLOD);
    }
    // 2.5D 等距立体车辆渲染器（轿车 / SUV / 出租车 / 城市公交 / 厢式货车：车身、车顶、车窗玻璃、轮胎、车灯与阴影！）
    _drawIsoVehicle(ctx, cx, cy, tw, th, s, car, rawFx, rawFy, night, isMacroLOD) {
      const fLen = Math.hypot(rawFx, rawFy);
      const fx = fLen > 1e-3 ? rawFx / fLen : 1;
      const fy = fLen > 1e-3 ? rawFy / fLen : 0;
      const rx = -fy;
      const ry = fx;
      const proj = (u, v, z) => {
        const gx = u * fx + v * rx;
        const gy = u * fy + v * ry;
        return [cx + (gx - gy) * tw, cy + (gx + gy) * th - z];
      };
      const fillQuad = (p0, p1, p2, p3, fill, stroke = null, lw = 0.7) => {
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw;
          ctx.stroke();
        }
      };
      const kind = car.kind || (car.isBus ? "bus" : "sedan");
      const halfLen = kind === "bus" ? 0.27 : kind === "truck" ? 0.24 : kind === "suv" ? 0.195 : 0.18;
      const halfWid = kind === "bus" ? 0.085 : kind === "truck" ? 0.082 : kind === "suv" ? 0.08 : 0.075;
      if (isMacroLOD) {
        const p0 = proj(-halfLen, -halfWid, 1.2 * s);
        const p1 = proj(halfLen, -halfWid, 1.2 * s);
        const p2 = proj(halfLen, halfWid, 1.2 * s);
        const p3 = proj(-halfLen, halfWid, 1.2 * s);
        fillQuad(p0, p1, p2, p3, car.color || "#3B82F6", "rgba(15,23,42,0.45)", 0.6);
        return;
      }
      const frontVisible = fx + fy >= 0;
      const rightVisible = fx - fy >= 0;
      const visSideV = rightVisible ? halfWid : -halfWid;
      const visEndU = frontVisible ? halfLen : -halfLen;
      const outline = "rgba(15, 23, 42, 0.58)";
      const outlineW = Math.max(0.55, 0.72 * s);
      const drawBox = (u0, u1, v0, v1, z0, z1, baseHex, topHex = null) => {
        const topCol = topHex ? lerpColor(topHex, "#0F172A", night * 0.32) : night > 0.25 ? lerpColor(baseHex, "#0F172A", night * 0.22) : lerpColor(baseHex, "#FFFFFF", 0.16);
        const litFace = lerpColor(baseHex, "#0F172A", 0.1 + night * 0.35);
        const darkFace = lerpColor(baseHex, "#0F172A", 0.28 + night * 0.34);
        const uFace = frontVisible ? u1 : u0;
        const vFace = rightVisible ? v1 : v0;
        const uNormX = frontVisible ? fx - fy : -(fx - fy);
        const endCol = uNormX < 0 ? litFace : darkFace;
        const sideCol = uNormX < 0 ? darkFace : litFace;
        fillQuad(
          proj(uFace, v0, z0),
          proj(uFace, v1, z0),
          proj(uFace, v1, z1),
          proj(uFace, v0, z1),
          endCol,
          outline,
          outlineW
        );
        fillQuad(
          proj(u0, vFace, z0),
          proj(u1, vFace, z0),
          proj(u1, vFace, z1),
          proj(u0, vFace, z1),
          sideCol,
          outline,
          outlineW
        );
        fillQuad(
          proj(u0, v0, z1),
          proj(u1, v0, z1),
          proj(u1, v1, z1),
          proj(u0, v1, z1),
          topCol,
          outline,
          outlineW
        );
      };
      const shPad = 0.025;
      fillQuad(
        proj(-halfLen - shPad, -halfWid - shPad, 0),
        proj(halfLen + shPad, -halfWid - shPad, 0),
        proj(halfLen + shPad, halfWid + shPad, 0),
        proj(-halfLen - shPad, halfWid + shPad, 0),
        "rgba(15, 23, 42, 0.34)"
      );
      if (night > 0.2) {
        const b0 = proj(halfLen, -halfWid * 0.72, 0.4 * s);
        const b1 = proj(halfLen, halfWid * 0.72, 0.4 * s);
        const b2 = proj(halfLen + 0.36, halfWid * 1.45, 0.2 * s);
        const b3 = proj(halfLen + 0.36, -halfWid * 1.45, 0.2 * s);
        fillQuad(b0, b1, b2, b3, `rgba(254, 240, 138, ${(night * 0.28).toFixed(2)})`);
      }
      const drawWheels = (uBack, uFront, rMul = 1) => {
        const wr = Math.max(1, 1.35 * s * rMul);
        for (const wu of [uBack, uFront]) {
          const [wx2, wy] = proj(wu, visSideV * 1.03, 0.9 * s);
          ctx.fillStyle = "#0F172A";
          ctx.beginPath();
          ctx.ellipse(wx2, wy, wr * 1.05, wr * 0.85, 0, 0, Math.PI * 2);
          ctx.fill();
          if (s >= 0.8) {
            ctx.fillStyle = "#CBD5E1";
            ctx.beginPath();
            ctx.arc(wx2, wy, Math.max(0.45, 0.48 * s * rMul), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      };
      const bodyHex = car.color || "#3B82F6";
      const glassDay = "#7DD3FC";
      const glassDark = "#1E293B";
      const windCol = night > 0.35 ? "#334155" : "#BAE6FD";
      const sideGlassCol = night > 0.35 && kind === "bus" ? "#FDE68A" : lerpColor(glassDark, glassDay, 0.32);
      if (kind === "bus") {
        drawWheels(-0.16, 0.16, 1.15);
        drawBox(-halfLen, halfLen, -halfWid, halfWid, 1 * s, 3.8 * s, bodyHex, bodyHex);
        drawBox(-halfLen, halfLen, -halfWid, halfWid, 3.8 * s, 7.2 * s, car.secondaryColor || "#F8FAFC", car.roofColor || "#E0F2FE");
        fillQuad(
          proj(-halfLen + 0.035, visSideV, 4.15 * s),
          proj(halfLen - 0.035, visSideV, 4.15 * s),
          proj(halfLen - 0.035, visSideV, 6.25 * s),
          proj(-halfLen + 0.035, visSideV, 6.25 * s),
          sideGlassCol
        );
        fillQuad(
          proj(visEndU, -halfWid * 0.78, 4.15 * s),
          proj(visEndU, halfWid * 0.78, 4.15 * s),
          proj(visEndU, halfWid * 0.78, 6.35 * s),
          proj(visEndU, -halfWid * 0.78, 6.35 * s),
          windCol
        );
        if (s >= 0.72) {
          drawBox(-0.14, -0.02, -0.048, 0.048, 7.2 * s, 8 * s, "#CBD5E1", "#F8FAFC");
          drawBox(0.05, 0.15, -0.048, 0.048, 7.2 * s, 8 * s, "#CBD5E1", "#F8FAFC");
        }
        if (frontVisible && s >= 0.75) {
          fillQuad(
            proj(halfLen, -halfWid * 0.52, 6.42 * s),
            proj(halfLen, halfWid * 0.52, 6.42 * s),
            proj(halfLen, halfWid * 0.52, 6.92 * s),
            proj(halfLen, -halfWid * 0.52, 6.92 * s),
            "#FBBF24"
          );
        }
      } else if (kind === "truck") {
        drawWheels(-0.15, 0.14, 1.12);
        const drawCargo = () => {
          drawBox(-halfLen, 0.055, -halfWid, halfWid, 1.4 * s, 7.1 * s, car.secondaryColor || "#F8FAFC", "#FFFFFF");
          fillQuad(
            proj(-halfLen + 0.03, visSideV, 3.6 * s),
            proj(0.025, visSideV, 3.6 * s),
            proj(0.025, visSideV, 4.45 * s),
            proj(-halfLen + 0.03, visSideV, 4.45 * s),
            bodyHex
          );
        };
        const drawCab = () => {
          drawBox(0.07, halfLen, -halfWid * 0.92, halfWid * 0.92, 1 * s, 5.5 * s, bodyHex, bodyHex);
          fillQuad(
            proj(0.11, visSideV * 0.92, 3.45 * s),
            proj(halfLen - 0.025, visSideV * 0.92, 3.45 * s),
            proj(halfLen - 0.025, visSideV * 0.92, 4.95 * s),
            proj(0.11, visSideV * 0.92, 4.95 * s),
            sideGlassCol
          );
          if (frontVisible) {
            fillQuad(
              proj(halfLen, -halfWid * 0.72, 3.4 * s),
              proj(halfLen, halfWid * 0.72, 3.4 * s),
              proj(halfLen, halfWid * 0.72, 4.95 * s),
              proj(halfLen, -halfWid * 0.72, 4.95 * s),
              windCol
            );
          }
        };
        if (frontVisible) {
          drawCargo();
          drawCab();
        } else {
          drawCab();
          drawCargo();
        }
      } else {
        const isSuv = kind === "suv";
        const isTaxi = kind === "taxi";
        const bodyTopZ = (isSuv ? 3.7 : 3.3) * s;
        const cabTopZ = (isSuv ? 6.4 : 5.7) * s;
        const cabU0 = isSuv ? -0.165 : -0.115;
        const cabU1 = 0.078;
        const cabW = halfWid * 0.86;
        const cabSideV = rightVisible ? cabW : -cabW;
        const cabEndU = frontVisible ? cabU1 : cabU0;
        drawWheels(-0.11, 0.11, isSuv ? 1.08 : 0.96);
        drawBox(-halfLen, halfLen, -halfWid, halfWid, 0.95 * s, bodyTopZ, bodyHex, bodyHex);
        if (isTaxi && s >= 0.78) {
          for (let k = -2; k <= 2; k++) {
            const uA = k * 0.055 - 0.022;
            const uB = uA + 0.044;
            fillQuad(
              proj(uA, visSideV, 2 * s),
              proj(uB, visSideV, 2 * s),
              proj(uB, visSideV, 2.65 * s),
              proj(uA, visSideV, 2.65 * s),
              k % 2 === 0 ? "#0F172A" : "#F8FAFC"
            );
          }
        }
        drawBox(cabU0, cabU1, -cabW, cabW, bodyTopZ, cabTopZ, bodyHex, car.roofColor || bodyHex);
        fillQuad(
          proj(cabU0 + 0.022, cabSideV, bodyTopZ + 0.32 * s),
          proj(cabU1 - 0.022, cabSideV, bodyTopZ + 0.32 * s),
          proj(cabU1 - 0.022, cabSideV, cabTopZ - 0.35 * s),
          proj(cabU0 + 0.022, cabSideV, cabTopZ - 0.35 * s),
          sideGlassCol
        );
        fillQuad(
          proj(cabEndU, -cabW * 0.8, bodyTopZ + 0.32 * s),
          proj(cabEndU, cabW * 0.8, bodyTopZ + 0.32 * s),
          proj(cabEndU, cabW * 0.8, cabTopZ - 0.32 * s),
          proj(cabEndU, -cabW * 0.8, cabTopZ - 0.32 * s),
          windCol
        );
        if (isTaxi) {
          drawBox(-0.024, 0.024, -0.036, 0.036, cabTopZ, cabTopZ + 1.15 * s, "#FDE047", "#FEF9C3");
        }
      }
      const lightZ = (kind === "bus" || kind === "truck" ? 2.2 : 2.05) * s;
      const lightCol = frontVisible ? night > 0.25 ? "#FEF08A" : "#FEF9C3" : night > 0.25 ? "#F87171" : "#DC2626";
      const lr = Math.max(0.75, (night > 0.25 ? 1.15 : 0.9) * s);
      for (const lv of [-halfWid * 0.6, halfWid * 0.6]) {
        const [lx, ly] = proj(visEndU, lv, lightZ);
        ctx.fillStyle = lightCol;
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    _drawCityWalker(ctx, eng, wk, cam, H, tw, th, night) {
      const s = cam.zoom;
      const W = this.W;
      const [sx, sy] = this.gridToScreen(wk.x, wk.y, cam, H, W);
      if (sx < -16 || sx > W + 16 || sy < -20 || sy > H + 16) return;
      let lift = 0;
      if (wk.mode === "road") {
        const l0 = this._getTileRoadLift(eng.tileAt(wk.fromX, wk.fromY));
        const l1 = this._getTileRoadLift(eng.tileAt(wk.toX, wk.toY));
        lift = (l0 + (l1 - l0) * (wk.t || 0)) * s;
      }
      this._drawIsoWalker(ctx, sx, sy - lift, tw, th, s, wk, night);
    }
    // 2.5D 街景与公园行人渲染器（脚底投影、交替迈步双腿、彩色外套/上衣、摆动双臂、肤色头部与发冠、可选手提袋/背包/遮阳伞！）
    _drawIsoWalker(ctx, sx, sy, tw, th, s, wk, night) {
      const h = s * (wk.heightScale || 1);
      const swing = Math.sin(wk.stride || 0);
      const bob = Math.abs(Math.cos(wk.stride || 0)) * 0.65 * h;
      const svx = ((wk.dx || 0) - (wk.dy || 0)) * tw;
      const svy = ((wk.dx || 0) + (wk.dy || 0)) * th;
      const sl = Math.hypot(svx, svy);
      const ux = sl > 0.01 ? svx / sl : 1;
      const uy = sl > 0.01 ? svy / sl : 0;
      const shirt = lerpColor(wk.color || "#3B82F6", "#0F172A", night * 0.32);
      const pants = lerpColor(wk.pantsColor || "#1E293B", "#0F172A", night * 0.3);
      const skin = lerpColor(wk.skinTone || "#FDBA74", "#0F172A", night * 0.28);
      const hair = wk.hairColor || "#0F172A";
      const outline = "rgba(15, 23, 42, 0.58)";
      ctx.fillStyle = "rgba(15, 23, 42, 0.30)";
      ctx.beginPath();
      ctx.ellipse(sx, sy + 0.35 * h, Math.max(1.2, 2 * h), Math.max(0.65, 1 * h), 0, 0, Math.PI * 2);
      ctx.fill();
      const hipY = sy - 2.65 * h - bob * 0.45;
      ctx.strokeStyle = pants;
      ctx.lineWidth = Math.max(1, 1.25 * h);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sx - 0.55 * h, hipY);
      ctx.lineTo(sx - 0.55 * h + ux * swing * 1.45 * h, sy + uy * swing * 0.55 * h);
      ctx.moveTo(sx + 0.55 * h, hipY);
      ctx.lineTo(sx + 0.55 * h - ux * swing * 1.45 * h, sy - uy * swing * 0.55 * h);
      ctx.stroke();
      const shoulderY = sy - 5.35 * h - bob;
      if (wk.accessory === "backpack" && s >= 0.8) {
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.ellipse(sx - ux * 1.05 * h, shoulderY + 1.25 * h, Math.max(0.5, 0.9 * h), Math.max(0.5, 1.25 * h), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = shirt;
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(0.5, 0.65 * h);
      ctx.beginPath();
      ctx.moveTo(sx - 1.42 * h, shoulderY + 0.25 * h);
      ctx.lineTo(sx + 1.42 * h, shoulderY + 0.25 * h);
      ctx.lineTo(sx + 1.15 * h, hipY + 0.35 * h);
      ctx.lineTo(sx - 1.15 * h, hipY + 0.35 * h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (s >= 0.72) {
        ctx.strokeStyle = shirt;
        ctx.lineWidth = Math.max(0.8, 0.95 * h);
        ctx.beginPath();
        ctx.moveTo(sx - 1.35 * h, shoulderY + 0.55 * h);
        ctx.lineTo(sx - 1.55 * h - ux * swing * 0.95 * h, hipY + 0.2 * h);
        ctx.moveTo(sx + 1.35 * h, shoulderY + 0.55 * h);
        ctx.lineTo(sx + 1.55 * h + ux * swing * 0.95 * h, hipY + 0.2 * h);
        ctx.stroke();
        if (wk.accessory === "bag" && s >= 0.85) {
          ctx.fillStyle = "#FDE047";
          ctx.strokeStyle = outline;
          ctx.lineWidth = 0.45 * h;
          ctx.fillRect(sx + 1.25 * h, hipY - 0.1 * h, 1.25 * h, 1.4 * h);
          ctx.strokeRect(sx + 1.25 * h, hipY - 0.1 * h, 1.25 * h, 1.4 * h);
        }
      }
      const headY = sy - 6.65 * h - bob;
      const headR = Math.max(1, 1.32 * h);
      ctx.fillStyle = skin;
      ctx.strokeStyle = outline;
      ctx.lineWidth = Math.max(0.45, 0.55 * h);
      ctx.beginPath();
      ctx.arc(sx, headY, headR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(sx, headY - 0.15 * h, headR * 1.02, Math.PI * 1.05, Math.PI * 1.95);
      ctx.closePath();
      ctx.fill();
      if (wk.accessory === "umbrella" && s >= 0.82) {
        const umbY = headY - 1.75 * h;
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = Math.max(0.55, 0.65 * h);
        ctx.beginPath();
        ctx.moveTo(sx + 0.8 * h, shoulderY + 0.8 * h);
        ctx.lineTo(sx, umbY);
        ctx.stroke();
        ctx.fillStyle = lerpColor(wk.umbrellaColor || "#F43F5E", "#0F172A", night * 0.3);
        ctx.strokeStyle = outline;
        ctx.lineWidth = Math.max(0.45, 0.55 * h);
        ctx.beginPath();
        ctx.arc(sx, umbY + 0.8 * h, Math.max(0.5, 2.55 * h), Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    // 沿三段连续轨道路网采样编组车厢坐标与切向（支持 90° 弯道、桥梁与 2 格尽头往返平滑贴合！）
    _sampleTrainCarPose(tr, sOff) {
      const fx = tr.fromX;
      const fy = tr.fromY;
      const tx = tr.toX;
      const ty = tr.toY;
      const baseDx = tx - fx;
      const baseDy = ty - fy;
      const u = (tr.t || 0) + sOff;
      if (u >= 0 && u <= 1) {
        return { x: fx + baseDx * u, y: fy + baseDy * u, dx: baseDx, dy: baseDy };
      }
      if (u > 1) {
        const rem = u - 1;
        const nx = Number.isFinite(tr.nextX) ? tr.nextX : tx + baseDx;
        const ny = Number.isFinite(tr.nextY) ? tr.nextY : ty + baseDy;
        if (nx === fx && ny === fy) {
          return { x: tx + baseDx * Math.min(0.18, rem), y: ty + baseDy * Math.min(0.18, rem), dx: baseDx, dy: baseDy };
        }
        const ndx = nx - tx;
        const ndy = ny - ty;
        return { x: tx + ndx * rem, y: ty + ndy * rem, dx: ndx || baseDx, dy: ndy || baseDy };
      }
      const back = -u;
      const px = Number.isFinite(tr.prevX) ? tr.prevX : fx - baseDx;
      const py = Number.isFinite(tr.prevY) ? tr.prevY : fy - baseDy;
      if (px === fx && py === fy || px === tx && py === ty) {
        return { x: fx - baseDx * Math.min(0.18, back), y: fy - baseDy * Math.min(0.18, back), dx: baseDx, dy: baseDy };
      }
      const pdx = fx - px;
      const pdy = fy - py;
      return { x: fx - pdx * back, y: fy - pdy * back, dx: pdx || baseDx, dy: pdy || baseDy };
    }
    // 2.5D 三节铰接式立体地铁/城际列车渲染器（流线驾驶舱、全景客窗、受电弓/空调机组、连接风挡、车头大灯与尾灯！）
    _drawIsoTrain(ctx, eng, tr, liftBase, isMetro, cam, H, night = 0, isMacroLOD = false) {
      const s = cam.zoom;
      const tw = ISO_TW * s;
      const th = ISO_TH * s;
      const W = this.W;
      const [chkX, chkY] = this.gridToScreen(tr.x, tr.y, cam, H, W);
      if (chkX < -70 || chkX > W + 70 || chkY < -60 || chkY > H + 60) return;
      const isSubway = isMetro || tr.livery === "subway";
      const bodyHex = isSubway ? "#F1F5F9" : "#FFFFFF";
      const roofHex = isSubway ? "#CBD5E1" : "#E2E8F0";
      const stripeHex = isSubway ? "#06B6D4" : "#2563EB";
      const accentHex = isSubway ? "#0284C7" : "#DC2626";
      const cars = [
        { role: "lead", pose: this._sampleTrainCarPose(tr, 0.34) },
        { role: "mid", pose: this._sampleTrainCarPose(tr, 0) },
        { role: "tail", pose: this._sampleTrainCarPose(tr, -0.34) }
      ];
      const getCarLift = (gx, gy) => {
        if (!eng) return liftBase * s;
        const elev = eng._getTrackElevation ? eng._getTrackElevation(Math.round(gx), Math.round(gy), tr.trackType) : 0;
        if (elev > 0) return 12 * s;
        const tile = eng.tileAt ? eng.tileAt(Math.round(gx), Math.round(gy)) : null;
        if (tile && tile.terrain === "water") return 5.5 * s;
        return liftBase * s;
      };
      if (isMacroLOD) {
        const pLead = this.gridToScreen(cars[0].pose.x, cars[0].pose.y, cam, H, W);
        const pMid = this.gridToScreen(cars[1].pose.x, cars[1].pose.y, cam, H, W);
        const pTail = this.gridToScreen(cars[2].pose.x, cars[2].pose.y, cam, H, W);
        const l = liftBase * s;
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
        ctx.lineWidth = Math.max(4.5, 8.2 * s);
        ctx.beginPath();
        ctx.moveTo(pTail[0], pTail[1] - l - 2 * s);
        ctx.lineTo(pMid[0], pMid[1] - l - 2 * s);
        ctx.lineTo(pLead[0], pLead[1] - l - 2 * s);
        ctx.stroke();
        ctx.strokeStyle = bodyHex;
        ctx.lineWidth = Math.max(3.2, 6.2 * s);
        ctx.stroke();
        ctx.strokeStyle = stripeHex;
        ctx.lineWidth = Math.max(1.5, 2.5 * s);
        ctx.stroke();
        ctx.fillStyle = "#FEF08A";
        ctx.beginPath();
        ctx.arc(pLead[0], pLead[1] - l - 2 * s, Math.max(1.4, 2 * s), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      const ordered = cars.map((c) => {
        const [sx, sy] = this.gridToScreen(c.pose.x, c.pose.y, cam, H, W);
        return { ...c, sx, sy: sy - getCarLift(c.pose.x, c.pose.y), depth: c.pose.x + c.pose.y };
      }).sort((a, b) => a.depth - b.depth);
      const fillQuad = (p0, p1, p2, p3, fill, stroke = null, lw = 0.7) => {
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.lineTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lw;
          ctx.stroke();
        }
      };
      const outline = "rgba(15, 23, 42, 0.72)";
      const outlineW = Math.max(0.55, 0.78 * s);
      const halfLen = 0.155;
      const halfWid = isSubway ? 0.095 : 0.098;
      ctx.save();
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = Math.max(2.6, 5.4 * s);
      ctx.lineCap = "butt";
      const cByRole = Object.fromEntries(ordered.map((c) => [c.role, c]));
      for (const [a, b] of [
        [cByRole.tail, cByRole.mid],
        [cByRole.mid, cByRole.lead]
      ]) {
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy - 3.6 * s);
        ctx.lineTo(b.sx, b.sy - 3.6 * s);
        ctx.stroke();
      }
      for (const car of ordered) {
        const fLen = Math.hypot(car.pose.dx, car.pose.dy);
        const fx = fLen > 1e-3 ? car.pose.dx / fLen : 1;
        const fy = fLen > 1e-3 ? car.pose.dy / fLen : 0;
        const rx = -fy;
        const ry = fx;
        const cx = car.sx;
        const cy = car.sy;
        const proj = (u, v, z) => {
          const gx = u * fx + v * rx;
          const gy = u * fy + v * ry;
          return [cx + (gx - gy) * tw, cy + (gx + gy) * th - z];
        };
        const frontVisible = fx + fy >= 0;
        const rightVisible = fx - fy >= 0;
        const visSideV = rightVisible ? halfWid : -halfWid;
        const visEndU = frontVisible ? halfLen : -halfLen;
        const uNormX = frontVisible ? fx - fy : -(fx - fy);
        const drawBox = (u0, u1, v0, v1, z0, z1, baseHex, topHex = null) => {
          const topCol = topHex ? lerpColor(topHex, "#0F172A", night * 0.34) : lerpColor(baseHex, "#FFFFFF", 0.12);
          const litFace = lerpColor(baseHex, "#0F172A", 0.08 + night * 0.34);
          const darkFace = lerpColor(baseHex, "#0F172A", 0.24 + night * 0.36);
          const uFace = frontVisible ? u1 : u0;
          const vFace = rightVisible ? v1 : v0;
          const endCol = uNormX < 0 ? litFace : darkFace;
          const sideCol = uNormX < 0 ? darkFace : litFace;
          fillQuad(proj(uFace, v0, z0), proj(uFace, v1, z0), proj(uFace, v1, z1), proj(uFace, v0, z1), endCol, outline, outlineW);
          fillQuad(proj(u0, vFace, z0), proj(u1, vFace, z0), proj(u1, vFace, z1), proj(u0, vFace, z1), sideCol, outline, outlineW);
          fillQuad(proj(u0, v0, z1), proj(u1, v0, z1), proj(u1, v1, z1), proj(u0, v1, z1), topCol, outline, outlineW);
        };
        fillQuad(
          proj(-halfLen - 0.02, -halfWid - 0.02, 0),
          proj(halfLen + 0.02, -halfWid - 0.02, 0),
          proj(halfLen + 0.02, halfWid + 0.02, 0),
          proj(-halfLen - 0.02, halfWid + 0.02, 0),
          "rgba(12, 22, 36, 0.36)"
        );
        if (car.role === "lead" && night > 0.18) {
          fillQuad(
            proj(halfLen, -halfWid * 0.75, 0.8 * s),
            proj(halfLen, halfWid * 0.75, 0.8 * s),
            proj(halfLen + 0.48, halfWid * 1.65, 0.2 * s),
            proj(halfLen + 0.48, -halfWid * 1.65, 0.2 * s),
            `rgba(254, 240, 138, ${(night * 0.34).toFixed(2)})`
          );
        }
        drawBox(-halfLen * 0.92, halfLen * 0.92, -halfWid * 0.9, halfWid * 0.9, 0.4 * s, 1.7 * s, "#1E293B", "#334155");
        drawBox(-halfLen, halfLen, -halfWid, halfWid, 1.7 * s, 7.2 * s, bodyHex, roofHex);
        const bandCol = lerpColor(stripeHex, "#0F172A", night * 0.25);
        fillQuad(
          proj(-halfLen + 5e-3, visSideV, 2.25 * s),
          proj(halfLen - 5e-3, visSideV, 2.25 * s),
          proj(halfLen - 5e-3, visSideV, 3.65 * s),
          proj(-halfLen + 5e-3, visSideV, 3.65 * s),
          bandCol
        );
        fillQuad(
          proj(visEndU, -halfWid * 0.92, 2.25 * s),
          proj(visEndU, halfWid * 0.92, 2.25 * s),
          proj(visEndU, halfWid * 0.92, 3.65 * s),
          proj(visEndU, -halfWid * 0.92, 3.65 * s),
          car.role === "lead" || car.role === "tail" ? accentHex : bandCol
        );
        const sideWinCol = night > 0.28 ? "#FDE68A" : "#0F172A";
        const sideWinHi = night > 0.28 ? "#FEF9C3" : "#38BDF8";
        const winSegs = [
          [-0.125, -0.055],
          [-0.035, 0.035],
          [0.055, 0.125]
        ];
        for (const [wu0, wu1] of winSegs) {
          fillQuad(
            proj(wu0, visSideV, 4.15 * s),
            proj(wu1, visSideV, 4.15 * s),
            proj(wu1, visSideV, 6.2 * s),
            proj(wu0, visSideV, 6.2 * s),
            sideWinCol
          );
          if (s >= 0.7) {
            fillQuad(
              proj(wu0 + 8e-3, visSideV, 5.4 * s),
              proj(wu1 - 8e-3, visSideV, 5.4 * s),
              proj(wu1 - 8e-3, visSideV, 6 * s),
              proj(wu0 + 8e-3, visSideV, 6 * s),
              sideWinHi
            );
          }
        }
        if (isSubway) {
          drawBox(-0.085, 0.085, -0.055, 0.055, 7.2 * s, 8.1 * s, "#94A3B8", "#E2E8F0");
          fillQuad(
            proj(-halfLen * 0.85, -0.022, 7.28 * s),
            proj(halfLen * 0.85, -0.022, 7.28 * s),
            proj(halfLen * 0.85, 0.022, 7.28 * s),
            proj(-halfLen * 0.85, 0.022, 7.28 * s),
            stripeHex
          );
        } else if (car.role === "mid" && s >= 0.65) {
          const [pBaseX, pBaseY] = proj(0, 0, 7.2 * s);
          ctx.strokeStyle = "#334155";
          ctx.lineWidth = Math.max(0.8, 1.15 * s);
          ctx.beginPath();
          ctx.moveTo(pBaseX - 3 * s, pBaseY);
          ctx.lineTo(pBaseX, pBaseY - 3.6 * s);
          ctx.lineTo(pBaseX + 3 * s, pBaseY);
          ctx.moveTo(pBaseX - 3.8 * s, pBaseY - 3.6 * s);
          ctx.lineTo(pBaseX + 3.8 * s, pBaseY - 3.6 * s);
          ctx.stroke();
        } else {
          drawBox(-0.07, 0.07, -0.048, 0.048, 7.2 * s, 7.9 * s, "#CBD5E1", "#F8FAFC");
        }
        if (car.role === "lead" && frontVisible || car.role === "tail" && !frontVisible) {
          const isHeadEnd = car.role === "lead" && frontVisible;
          fillQuad(
            proj(visEndU, -halfWid * 0.78, 4.1 * s),
            proj(visEndU, halfWid * 0.78, 4.1 * s),
            proj(visEndU, halfWid * 0.78, 6.4 * s),
            proj(visEndU, -halfWid * 0.78, 6.4 * s),
            "#0F172A"
          );
          fillQuad(
            proj(visEndU, -halfWid * 0.5, 6.45 * s),
            proj(visEndU, halfWid * 0.5, 6.45 * s),
            proj(visEndU, halfWid * 0.5, 6.95 * s),
            proj(visEndU, -halfWid * 0.5, 6.95 * s),
            isSubway ? "#22D3EE" : "#FBBF24"
          );
          const lCol = isHeadEnd ? "#FEF08A" : "#EF4444";
          const lr = Math.max(0.9, (night > 0.25 ? 1.55 : 1.15) * s);
          for (const lv of [-halfWid * 0.56, halfWid * 0.56]) {
            const [lx, ly] = proj(visEndU, lv, 2.55 * s);
            ctx.fillStyle = lCol;
            ctx.beginPath();
            ctx.arc(lx, ly, lr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }
    _drawStatusWarnings(ctx, eng, cam, H, t, vis = null) {
      const bob = Math.sin(t * 5) * 3;
      const minGx = vis ? vis.minGx : 0;
      const maxGx = vis ? vis.maxGx : MAX_GRID_SIZE - 1;
      const minGy = vis ? vis.minGy : 0;
      const maxGy = vis ? vis.maxGy : MAX_GRID_SIZE - 1;
      for (let gy = minGy; gy <= maxGy; gy++) {
        for (let gx = minGx; gx <= maxGx; gx++) {
          const tile = eng.tileAt(gx, gy);
          const b = tile && tile.building;
          if (!b) continue;
          const def = FACILITY_MAP[b.id];
          if (!def || def.isRoad || def.isTrack || b.id === "city_hall") continue;
          let icon = null;
          let bg = "#DC2626";
          if (!b.hasRoad && def.needsRoad) {
            icon = "\u{1F6E3}";
            bg = "#D97706";
          } else if (!b.powered && def.powerUse > 0) {
            icon = "\u26A1";
            bg = "#DC2626";
          } else if (!b.watered && def.waterUse > 0) {
            icon = "\u{1F4A7}";
            bg = "#0284C7";
          }
          if (!icon) continue;
          const [sx, sy] = this.gridToScreen(tile.x, tile.y, cam, H);
          const wy = sy - 38 * cam.zoom + bob;
          ctx.save();
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(sx, wy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = "#FFFFFF";
          ctx.font = `700 10px ${FONT}`;
          ctx.fillText(icon, sx, wy + 0.5);
          ctx.restore();
        }
      }
    }
    _drawVFX(ctx, vfx, cam, H, hidePopups = false) {
      const s = cam.zoom;
      for (const h of vfx.holograms) {
        const p = h.t / h.dur;
        const [sx, sy] = this.gridToScreen(h.gx, h.gy, cam, H);
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.72;
        isoBox(ctx, sx, sy, ISO_TW * s * (0.95 + p * 0.12), ISO_TH * s * (0.95 + p * 0.12), 42 * s * (1 - p * 0.3), "#7DD3FC", "#38BDF8", "#0284C7");
        ctx.restore();
      }
      for (const bm of vfx.beams) {
        const p = bm.t / bm.dur;
        const [sx, sy] = this.gridToScreen(bm.gx, bm.gy, cam, H);
        const w = (16 - p * 10) * s;
        const h = (140 + p * 60) * s;
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.85;
        const g = ctx.createLinearGradient(sx, sy, sx, sy - h);
        g.addColorStop(0, bm.color);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(sx - w * 0.5, sy - h, w, h);
        ctx.restore();
      }
      for (const rg of vfx.rings) {
        const p = rg.t / rg.dur;
        const [sx, sy] = this.gridToScreen(rg.gx, rg.gy, cam, H);
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 2.6 * (1 - p);
        ctx.beginPath();
        ctx.ellipse(sx, sy, ISO_TW * s * rg.maxR * p, ISO_TH * s * rg.maxR * p, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const pt of vfx.particles) {
        const p = pt.t / pt.dur;
        const [sx, sy] = this.gridToScreen(pt.gx, pt.gy, cam, H);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(sx + pt.ox * s, sy + pt.oy * s, pt.r * s * (pt.kind === "dust" ? 1 + p * 0.8 : 1 - p * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (!hidePopups) {
        for (const pop of vfx.popups) {
          const p = pop.t / pop.dur;
          const [sx, sy] = this.gridToScreen(pop.gx, pop.gy, cam, H);
          ctx.save();
          ctx.globalAlpha = p < 0.7 ? 1 : Math.max(0, (1 - p) / 0.3);
          ctx.textAlign = "center";
          ctx.font = `900 ${pop.size}px ${FONT}`;
          ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
          ctx.lineWidth = 3;
          ctx.strokeText(pop.text, sx + pop.ox, sy + pop.oy);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, sx + pop.ox, sy + pop.oy);
          ctx.restore();
        }
      }
    }
    _drawCoastalBirdsAndClouds(ctx, vfx, night, cam, H) {
      ctx.save();
      for (const c of vfx.clouds) {
        ctx.fillStyle = `rgba(255,255,255,${c.alpha * (1 - night)})`;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.r * 1.7, c.r * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (cam) {
        ctx.strokeStyle = "rgba(255,255,255,0.82)";
        ctx.lineWidth = 1.4;
        vfx.birds.forEach((bd, idx) => {
          const gx = 3 + (bd.x + idx * 95) * 0.042 % 21;
          const gy = MAX_GRID_SIZE + 1.4 + idx % 3 * 1.15 + Math.sin(bd.phase * 0.3) * 0.35;
          const [bx, by] = this.gridToScreen(gx, gy, cam, H);
          if (bx < -16 || bx > this.W + 16 || by < 80 || by > H - 20) return;
          const flap = Math.sin(bd.phase) * 2.4;
          ctx.beginPath();
          ctx.moveTo(bx - bd.size, by + flap);
          ctx.quadraticCurveTo(bx - bd.size * 0.4, by - 2, bx, by);
          ctx.quadraticCurveTo(bx + bd.size * 0.4, by - 2, bx + bd.size, by + flap);
          ctx.stroke();
        });
      }
      ctx.restore();
    }
    // ============ 3. 参考视频 1:1 极简悬浮顶部 HUD（左上等级星章+笑脸、中上人口/建筑双胶囊、右上三币种+菜单） ============
    _renderTopHUD(ctx, game2, bpMode) {
      var _a, _b, _c, _d, _e, _f;
      const eng = game2.activeEngine;
      const st = eng.stats;
      const lvNum = eng.displayLevel || eng.mayorTier || 1;
      const lx = 34;
      const ly = 36;
      ctx.save();
      ctx.fillStyle = "rgba(30, 16, 48, 0.55)";
      ctx.beginPath();
      ctx.arc(lx, ly, 24, 0, Math.PI * 2);
      ctx.fill();
      const grad = ctx.createRadialGradient(lx - 6, ly - 8, 2, lx, ly, 22);
      grad.addColorStop(0, "#F472B6");
      grad.addColorStop(0.6, "#C026D3");
      grad.addColorStop(1, "#7E22CE");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FCE7F3";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      const nextTier = MAYOR_TIERS[eng.mayorTier];
      const progress = eng.displayLevel ? 0.78 : nextTier ? Math.min(1, st.population / Math.max(1, nextTier.popReq)) : 1;
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(lx, ly, 23.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 18px ${FONT}`;
      ctx.fillText(String(lvNum), lx, ly + 1);
      ctx.restore();
      if (!game2.visitingShowcase) {
        this._addBtn(lx - 24, ly - 24, 48, 48, "\u4EFB\u52A1", () => game2.openOverlay("quests"));
      }
      const advisorShowing = game2.guideline.active && !game2.guideline.isIntro && !game2.buildPanel;
      if (!game2.visitingShowcase && !advisorShowing) {
        const hVal = st.happiness;
        const emoji = hVal >= 75 ? "\u{1F60A}" : hVal >= 55 ? "\u{1F610}" : "\u{1F621}";
        const hCol = hVal >= 75 ? "#4ADE80" : hVal >= 55 ? "#FACC15" : "#FB923C";
        roundRect(ctx, 12, 66, 68, 22, 11);
        ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        ctx.fill();
        ctx.strokeStyle = `${hCol}99`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 11px ${FONT}`;
        ctx.fillText(`${emoji} ${hVal}%`, 46, 77.5);
      }
      const popText = eng.displayPopLabel || Math.round(game2.displayPop).toLocaleString();
      roundRect(ctx, 68, 15, 96, 32, 9);
      ctx.fillStyle = "rgba(20, 44, 78, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(125, 211, 252, 0.45)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.font = `700 12px ${FONT}`;
      ctx.fillStyle = "#7DD3FC";
      ctx.fillText("\u{1F465}", 75, 31.5);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 13.5px ${FONT}`;
      ctx.fillText(popText, 126, 31.5, 62);
      const rciX = 170;
      roundRect(ctx, rciX, 15, 84, 32, 9);
      ctx.fillStyle = "rgba(20, 44, 78, 0.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(125, 211, 252, 0.45)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      const rciItems = [
        { key: "R", lbl: "\u4F4F", val: (_b = (_a = st.demand) == null ? void 0 : _a.R) != null ? _b : 50, col: "#10B981" },
        { key: "C", lbl: "\u5546", val: (_d = (_c = st.demand) == null ? void 0 : _c.C) != null ? _d : 45, col: "#3B82F6" },
        { key: "I", lbl: "\u4EA7", val: (_f = (_e = st.demand) == null ? void 0 : _e.I) != null ? _f : 50, col: "#F59E0B" }
      ];
      rciItems.forEach((it, idx) => {
        const bx = rciX + 12 + idx * 25;
        const pct = Math.max(0.14, Math.min(1, (it.val + 60) / 160));
        roundRect(ctx, bx, 18, 10, 14, 3);
        ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
        ctx.fill();
        const bh = Math.max(3, Math.round(14 * pct));
        roundRect(ctx, bx, 18 + (14 - bh), 10, bh, 3);
        ctx.fillStyle = it.col;
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#E2E8F0";
        ctx.font = `700 8.5px ${FONT}`;
        ctx.fillText(it.lbl, bx + 5, 40);
      });
      if (!game2.visitingShowcase) {
        this._addBtn(rciX, 15, 84, 32, "RCI\u9700\u6C42", () => game2.openRules("rci"));
      }
      if (!game2.visitingShowcase) {
        const curOverlay = OVERLAY_MODES.find((o) => o.id === game2.overlayMode) || OVERLAY_MODES[0];
        const quickBtns = [
          { x: 260, kind: "map", label: "\u89C6\u56FE", active: game2.overlayMode !== "normal", col: curOverlay.color, fn: () => game2.cycleOverlay() },
          { x: 297, kind: "light", label: "\u663C\u591C", active: eng.lightingMode !== "day", col: "#FBBF24", fn: () => game2.cycleLighting() },
          { x: 334, kind: "menu", label: "\u83DC\u5355", active: false, col: "#7DD3FC", fn: () => game2.openOverlay("menu") }
        ];
        for (const qb of quickBtns) {
          roundRect(ctx, qb.x, 15, 32, 32, 9);
          ctx.fillStyle = qb.active ? "rgba(14, 116, 144, 0.92)" : "rgba(15, 23, 42, 0.8)";
          ctx.fill();
          ctx.strokeStyle = qb.active ? qb.col : "rgba(125, 211, 252, 0.44)";
          ctx.lineWidth = qb.active ? 1.6 : 1.1;
          ctx.stroke();
          const cxIcon = qb.x + 16;
          const cyIcon = 31;
          if (qb.kind === "light") {
            ctx.save();
            if (eng.lightingMode === "dusk") {
              ctx.fillStyle = "#FDE047";
              ctx.beginPath();
              ctx.arc(cxIcon, cyIcon, 6.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "rgba(14, 116, 144, 0.95)";
              ctx.beginPath();
              ctx.arc(cxIcon + 3.2, cyIcon - 2.2, 5.4, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.fillStyle = eng.lightingMode === "auto" ? "#38BDF8" : "#FACC15";
              ctx.beginPath();
              ctx.arc(cxIcon, cyIcon, 4.4, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = eng.lightingMode === "auto" ? "#7DD3FC" : "#FDE047";
              ctx.lineWidth = 1.6;
              for (let i = 0; i < 8; i++) {
                const a = Math.PI * 2 * i / 8;
                ctx.beginPath();
                ctx.moveTo(cxIcon + Math.cos(a) * 6.2, cyIcon + Math.sin(a) * 6.2);
                ctx.lineTo(cxIcon + Math.cos(a) * 8.6, cyIcon + Math.sin(a) * 8.6);
                ctx.stroke();
              }
            }
            ctx.restore();
          } else {
            ctx.textAlign = "center";
            ctx.fillStyle = "#FFFFFF";
            ctx.font = `800 14px ${FONT}`;
            ctx.fillText(qb.kind === "map" ? "\u{1F5FA}" : "\u2630", cxIcon, cyIcon + 0.5);
          }
          this._addBtn(qb.x, 15, 32, 32, qb.label, qb.fn);
        }
        if (game2.overlayMode !== "normal") {
          const bx = 88;
          const bw = 212;
          roundRect(ctx, bx, 52, bw, 22, 11);
          ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
          ctx.fill();
          ctx.strokeStyle = curOverlay.color;
          ctx.lineWidth = 1.3;
          ctx.stroke();
          ctx.textAlign = "left";
          ctx.fillStyle = curOverlay.color;
          ctx.font = `800 10.5px ${FONT}`;
          ctx.fillText(`\u{1F5FA} ${curOverlay.name}\u6570\u636E\u89C6\u56FE`, bx + 10, 63.5);
          ctx.textAlign = "right";
          ctx.fillStyle = "#CBD5E1";
          ctx.font = `700 10px ${FONT}`;
          ctx.fillText("\u56DE\u5B9E\u666F \u2715", bx + bw - 10, 63.5);
          this._addBtn(bx, 52, bw, 22, "\u9000\u51FA\u89C6\u56FE", () => {
            game2.overlayMode = "normal";
            game2.sound.playClick();
          });
          const legends = {
            landvalue: [
              ["#64748B", "\u666E\u901A"],
              ["#38BDF8", "\u4F18\u8D28"],
              ["#34D399", "\u9AD8\u4EF7"],
              ["#FACC15", "\u9EC4\u91D1"]
            ],
            pollution: [
              ["#22C55E", "\u7EFF\u80BA"],
              ["#10B981", "\u6D01\u51C0"],
              ["#F59E0B", "\u8F7B\u6C61"],
              ["#EF4444", "\u91CD\u6C61"]
            ],
            services: [
              ["#EF4444", "\u7F3A\u53E3"],
              ["#FACC15", "\u57FA\u7840"],
              ["#38BDF8", "\u826F\u597D"],
              ["#22C55E", "\u6EE1\u914D"]
            ],
            happiness: [
              ["#EF4444", "\u4F4E\u8FF7"],
              ["#FACC15", "\u4E00\u822C"],
              ["#84CC16", "\u6EE1\u610F"],
              ["#22C55E", "\u6781\u4F73"]
            ],
            power: [
              ["#EAB308", "\u7535\u7AD9"],
              ["#FACC15", "\u901A\u7535"],
              ["#EF4444", "\u7F3A\u7535"]
            ],
            water: [
              ["#0284C7", "\u6C34\u5382"],
              ["#38BDF8", "\u4F9B\u6C34"],
              ["#F97316", "\u7F3A\u6C34"]
            ]
          };
          const lg = legends[game2.overlayMode];
          if (lg) {
            roundRect(ctx, bx, 77, bw, 20, 10);
            ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
            ctx.fill();
            ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
            ctx.lineWidth = 0.9;
            ctx.stroke();
            const stepW = (bw - 16) / lg.length;
            lg.forEach(([col, txt], idx) => {
              const sx = bx + 12 + idx * stepW;
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.arc(sx, 87, 4, 0, Math.PI * 2);
              ctx.fill();
              ctx.textAlign = "left";
              ctx.fillStyle = "#E2E8F0";
              ctx.font = `700 9.5px ${FONT}`;
              ctx.fillText(txt, sx + 7, 87.5);
            });
          }
        }
        const cashDisplay = Math.abs(game2.displayCash) >= 1e4 ? `${(game2.displayCash / 1e4).toFixed(1)}\u4E07` : `$${Math.round(game2.displayCash).toLocaleString()}`;
        const scholar = eng.getScholarInfo();
        const deficit = eng.cash < 0;
        const resPills = [
          {
            y: 14,
            icon: deficit ? "\u26A0" : "\u{1FA99}",
            val: cashDisplay,
            stroke: deficit ? "#EF4444" : "rgba(250, 204, 21, 0.58)",
            btnLabel: "\u5E02\u653F",
            onClick: () => game2.openOverlay("policy")
          },
          {
            y: 44,
            icon: "\u{1F4DA}",
            val: `\u767E\u79D1 ${scholar.unlocked}/${scholar.total}`,
            stroke: "rgba(196, 181, 253, 0.62)",
            btnLabel: "\u767E\u79D1",
            onClick: () => game2.openAlmanac(null, "cards")
          },
          {
            y: 74,
            icon: "\u{1F4D6}",
            val: `${st.cityGrade || "B"}\u7EA7 \xB7 \u6CD5\u5178`,
            stroke: st.cityGradeColor || "#38BDF8",
            btnLabel: "\u6CD5\u5178",
            onClick: () => game2.openRules("core")
          }
        ];
        for (const rp of resPills) {
          const px = LOGICAL_W - 108;
          const pw = 98;
          roundRect(ctx, px, rp.y, pw, 25, 12.5);
          ctx.fillStyle = deficit && rp.btnLabel === "\u5E02\u653F" ? "rgba(127, 29, 29, 0.9)" : "rgba(15, 23, 42, 0.84)";
          ctx.fill();
          ctx.strokeStyle = rp.stroke;
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.textAlign = "left";
          ctx.font = `700 12px ${FONT}`;
          ctx.fillText(rp.icon, px + 7, rp.y + 13);
          ctx.textAlign = "right";
          ctx.fillStyle = "#FFFFFF";
          ctx.font = `800 11px ${FONT}`;
          ctx.fillText(rp.val, px + pw - 8, rp.y + 13, pw - 26);
          this._addBtn(px, rp.y, pw, 25, rp.btnLabel, rp.onClick);
        }
      }
      if ((bpMode === "power" || bpMode === "water") && !game2.visitingShowcase) {
        this._renderUtilitySupplyBar(ctx, game2, eng, bpMode, 164);
      }
    }
    // ============ 3.5 宽屏天际线式管理 HUD（左上信息视图+工具条、右上可交互战术小地图、底部全宽管理栏+模块化工具抽屉） ============
    _renderLandscapeTopAndMinimap(ctx, game2, H, bpMode) {
      const W = this.W;
      const eng = game2.activeEngine;
      const ix = 14;
      const iy = 12;
      const infoActive = game2.infoPanelOpen || game2.overlayMode !== "normal";
      ctx.save();
      ctx.fillStyle = infoActive ? "#0EA5E9" : "rgba(15, 23, 42, 0.88)";
      ctx.beginPath();
      ctx.arc(ix + 18, iy + 18, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = infoActive ? "#E0F2FE" : "rgba(56, 189, 248, 0.65)";
      ctx.lineWidth = infoActive ? 2.2 : 1.4;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 17px Georgia, serif`;
      ctx.fillText("i", ix + 18, iy + 19);
      ctx.restore();
      this._addBtn(ix, iy, 36, 36, "\u4FE1\u606F\u89C6\u56FE", () => game2.toggleInfoPanel());
      if (!game2.visitingShowcase) {
        const hasClaimableQuest = eng.getQuestStates().some((q) => q.canClaim);
        const quickBar = [
          { label: "\u{1F5FA} \u5168\u89C8", id: "\u5168\u89C8", accent: true, fn: () => game2.fitCity() },
          { label: "\u{1F3DB} \u5E02\u653F", id: "\u5E02\u653F", fn: () => game2.openOverlay("policy") },
          { label: "\u{1F4CB} \u4EFB\u52A1", id: "\u4EFB\u52A1", badge: hasClaimableQuest, fn: () => game2.openOverlay("quests") },
          { label: "\u{1F4D6} \u6CD5\u5178", id: "\u6CD5\u5178", fn: () => game2.openRules("core") },
          { label: "\u{1F4DA} \u767E\u79D1", id: "\u767E\u79D1", fn: () => game2.openAlmanac(null, "cards") },
          { label: "\u{1F306} \u793A\u8303\u57CE", id: "\u793A\u8303\u57CE", fn: () => game2.promptShowcaseVisit() },
          { label: "\u{1F4F1} \u7AD6\u5C4F", id: "\u5207\u6362\u6A2A\u7AD6\u5C4F", fn: () => game2.toggleViewMode() },
          { label: "\u2630 \u83DC\u5355", id: "\u83DC\u5355", fn: () => game2.openOverlay("menu") }
        ];
        ctx.save();
        ctx.font = `700 11px ${FONT}`;
        const maxQx = W - 186;
        const items = [];
        let totalW = 8;
        for (const qb of quickBar) {
          const qw = Math.max(56, Math.ceil(ctx.measureText(qb.label).width + 18));
          if (58 + totalW + qw > maxQx) break;
          items.push({ ...qb, qw });
          totalW += qw + 2;
        }
        if (items.length) {
          const barX = 58;
          const barY = 13;
          const barH = 34;
          const barW = totalW + 4;
          ctx.fillStyle = "rgba(2, 6, 23, 0.32)";
          roundRect(ctx, barX, barY + 3, barW, barH, 12);
          ctx.fill();
          const tbG = ctx.createLinearGradient(barX, barY, barX, barY + barH);
          tbG.addColorStop(0, "rgba(22, 34, 56, 0.92)");
          tbG.addColorStop(1, "rgba(13, 21, 38, 0.94)");
          roundRect(ctx, barX, barY, barW, barH, 12);
          ctx.fillStyle = tbG;
          ctx.fill();
          ctx.strokeStyle = "rgba(125, 211, 252, 0.38)";
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
          roundRect(ctx, barX + 10, barY + 1, barW - 20, 1.5, 1);
          ctx.fill();
          let qx = barX + 5;
          items.forEach((qb, idx) => {
            if (qb.accent) {
              roundRect(ctx, qx, barY + 4, qb.qw, barH - 8, 8);
              ctx.fillStyle = "rgba(14, 165, 233, 0.28)";
              ctx.fill();
              ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
              ctx.lineWidth = 1;
              ctx.stroke();
            }
            ctx.textAlign = "center";
            ctx.fillStyle = qb.accent ? "#E0F2FE" : "#F1F5F9";
            ctx.font = `700 11px ${FONT}`;
            ctx.fillText(qb.label, qx + qb.qw / 2, barY + barH / 2 + 0.5);
            if (qb.badge) {
              ctx.fillStyle = "#4ADE80";
              ctx.beginPath();
              ctx.arc(qx + qb.qw - 7, barY + 8, 3.6, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = "#064E3B";
              ctx.lineWidth = 1;
              ctx.stroke();
            }
            if (idx < items.length - 1 && !qb.accent) {
              ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
              ctx.fillRect(qx + qb.qw + 0.5, barY + 8, 1, barH - 16);
            }
            this._addBtn(qx, barY + 2, qb.qw, barH - 4, qb.id, qb.fn);
            qx += qb.qw + 2;
          });
        }
        ctx.restore();
      }
      if (game2.minimapVisible) {
        this._renderMinimap(ctx, game2, W - 170, 12, 156, 134);
      }
      if ((bpMode === "power" || bpMode === "water") && !game2.visitingShowcase) {
        this._renderUtilitySupplyBar(ctx, game2, eng, bpMode, 76);
      }
    }
    _renderInfoViewPanel(ctx, game2, H) {
      const eng = game2.activeEngine;
      const st = eng.stats;
      const px = 14;
      const py = 56;
      const pw = 210;
      const ph = Math.min(350, H - 140);
      ctx.save();
      roundRect(ctx, px, py, pw, ph, 14);
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#7DD3FC";
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText("\u{1F5FA} \u4FE1\u606F\u89C6\u56FE \xB7 INFO", px + 12, py + 19, pw - 54);
      this._drawCloseBtn(ctx, px + pw - 36, py + 5, () => {
        game2.infoPanelOpen = false;
        game2.overlayMode = "normal";
        game2.sound.playClick();
      });
      const bw = Math.floor((pw - 30) / 2);
      OVERLAY_MODES.forEach((ov, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = px + 10 + col * (bw + 8);
        const by = py + 36 + row * 30;
        const active = game2.overlayMode === ov.id;
        roundRect(ctx, bx, by, bw, 24, 7);
        ctx.fillStyle = active ? "#0284C7" : "rgba(30, 41, 59, 0.9)";
        ctx.fill();
        ctx.strokeStyle = active ? "#E0F2FE" : `${ov.color}66`;
        ctx.lineWidth = active ? 1.5 : 1;
        ctx.stroke();
        ctx.fillStyle = ov.color;
        ctx.beginPath();
        ctx.arc(bx + 10, by + 12, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = "left";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(ov.name, bx + 18, by + 12.5, bw - 22);
        this._addBtn(bx, by, bw, 24, `\u89C6\u56FE:${ov.short}`, () => game2.setOverlayMode(ov.id));
      });
      const statY = py + 166;
      ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
      ctx.beginPath();
      ctx.moveTo(px + 10, statY - 8);
      ctx.lineTo(px + pw - 10, statY - 8);
      ctx.stroke();
      const rows = [
        { lbl: "\u26A1 \u4F9B\u7535", val: `${st.powerSupply}/${st.powerDemand}`, ratio: st.powerDemand > 0 ? Math.min(1, st.powerSupply / Math.max(1, st.powerDemand)) : 1, col: "#FACC15" },
        { lbl: "\u{1F4A7} \u4F9B\u6C34", val: `${st.waterSupply}/${st.waterDemand}`, ratio: st.waterDemand > 0 ? Math.min(1, st.waterSupply / Math.max(1, st.waterDemand)) : 1, col: "#38BDF8" },
        { lbl: "\u{1F6A6} \u901A\u884C", val: `${st.trafficScore}%`, ratio: (st.trafficScore || 80) / 100, col: "#34D399" },
        { lbl: "\u{1F686} \u5BA2\u6D41", val: `${st.transitRidership || 0}\u4EBA \xB7 \u8F68${(st.railTiles || 0) + (st.metroTiles || 0)}`, ratio: Math.min(1, ((st.railTiles || 0) + (st.metroTiles || 0)) / 24), col: "#06B6D4" },
        { lbl: "\u{1F5FA} \u7248\u56FE", val: `${st.unlockedSectors}/${st.totalSectors}\u533A (${st.unlockedTiles}\u683C)`, ratio: st.unlockedSectors / st.totalSectors, col: "#A78BFA" }
      ];
      rows.forEach((r, i) => {
        const ry = statY + i * 32;
        ctx.textAlign = "left";
        ctx.fillStyle = "#E2E8F0";
        ctx.font = `700 10px ${FONT}`;
        ctx.fillText(r.lbl, px + 12, ry + 5);
        ctx.textAlign = "right";
        ctx.fillStyle = r.col;
        ctx.font = `800 10px ${FONT}`;
        ctx.fillText(r.val, px + pw - 12, ry + 5);
        roundRect(ctx, px + 12, ry + 14, pw - 24, 7, 3.5);
        ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
        ctx.fill();
        roundRect(ctx, px + 12, ry + 14, Math.max(8, Math.round((pw - 24) * Math.max(0.06, r.ratio))), 7, 3.5);
        ctx.fillStyle = r.col;
        ctx.fill();
      });
      ctx.restore();
    }
    // 右上角交互式 48×48 菱形战术小地图（点击/拖拽秒飞全图 + 相机视口框 + 缩放/全览钮）
    _renderMinimap(ctx, game2, x, y, w, h) {
      var _a;
      const eng = game2.activeEngine;
      const st = eng.stats;
      ctx.save();
      roundRect(ctx, x, y, w, h, 14);
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#7DD3FC";
      ctx.font = `800 10px ${FONT}`;
      ctx.fillText("\u{1F5FA} \u6218\u672F\u5730\u56FE", x + 10, y + 13);
      ctx.textAlign = "right";
      ctx.fillStyle = "#CBD5E1";
      ctx.font = `700 9.5px ${FONT}`;
      ctx.fillText(`${st.unlockedSectors}/${st.totalSectors}\u533A`, x + w - 10, y + 13);
      const mapX = x + 6;
      const mapY = y + 23;
      const mapW = w - 12;
      const mapH = h - 50;
      const cx = mapX + mapW * 0.5;
      const cy = mapY + mapH * 0.5;
      const tw = mapW * 0.46 / MAX_GRID_SIZE;
      const th = mapH * 0.46 / MAX_GRID_SIZE;
      const toMini = (gx, gy) => [cx + (gx - gy) * tw, cy + (gx + gy - (MAX_GRID_SIZE - 1)) * th];
      const pTop = toMini(0, 0);
      const pRight = toMini(MAX_GRID_SIZE - 1, 0);
      const pBot = toMini(MAX_GRID_SIZE - 1, MAX_GRID_SIZE - 1);
      const pLeft = toMini(0, MAX_GRID_SIZE - 1);
      ctx.beginPath();
      ctx.moveTo(pTop[0], pTop[1]);
      ctx.lineTo(pRight[0], pRight[1]);
      ctx.lineTo(pBot[0], pBot[1]);
      ctx.lineTo(pLeft[0], pLeft[1]);
      ctx.closePath();
      ctx.fillStyle = "#1E3A2F";
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
      const waterMeta = this._getWaterMeta(eng);
      const dotW = Math.max(1.8, tw * 2.1);
      const dotH = Math.max(1.3, th * 2.1);
      for (let gy = 0; gy < MAX_GRID_SIZE; gy += 1) {
        for (let gx = 0; gx < MAX_GRID_SIZE; gx += 1) {
          const tile = eng.tileAt(gx, gy);
          let col = null;
          if (tile.trackOverlay) {
            col = ((_a = FACILITY_MAP[tile.trackOverlay.id]) == null ? void 0 : _a.trackType) === "metro" ? "#22D3EE" : "#93C5FD";
          } else if (tile.building) {
            const def = FACILITY_MAP[tile.building.id];
            if (def == null ? void 0 : def.isTrack) col = def.trackType === "metro" ? "#22D3EE" : "#93C5FD";
            else if (def == null ? void 0 : def.isHighway) col = "#F97316";
            else if (def == null ? void 0 : def.isRoad) col = "#CBD5E1";
            else if ((def == null ? void 0 : def.zone) === "R") col = "#22C55E";
            else if ((def == null ? void 0 : def.zone) === "C") col = "#3B82F6";
            else if ((def == null ? void 0 : def.zone) === "I") col = "#F59E0B";
            else col = "#E879F9";
          } else if (tile.terrain === "water") {
            const wm = waterMeta[tile.idx];
            if ((wm == null ? void 0 : wm.kind) === "river") {
              col = tile.unlocked ? "#2DD4BF" : "#0F766E";
            } else if ((wm == null ? void 0 : wm.kind) === "lagoon") {
              col = tile.unlocked ? "#5EEAD4" : "#115E59";
            } else {
              const d = wm ? wm.depth : 0;
              col = tile.unlocked ? d === 0 ? "#38BDF8" : d === 1 ? "#0284C7" : "#0369A1" : d === 0 ? "#0E628D" : d === 1 ? "#0A4A72" : "#073558";
            }
          } else if (tile.unlocked) {
            col = tile.terrain === "sand" ? "#D6B97A" : "#4D8B3A";
          } else if (tile.terrain === "hill") {
            col = "#1F4231";
          }
          if (!col) continue;
          const [mx, my] = toMini(gx, gy);
          ctx.fillStyle = col;
          ctx.fillRect(mx - dotW * 0.5, my - dotH * 0.5, dotW, dotH);
        }
      }
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 0.6;
      for (let k = 1; k < 6; k++) {
        const g = k * SECTOR_SIZE - 0.5;
        const a1 = toMini(g, 0);
        const b1 = toMini(g, MAX_GRID_SIZE - 1);
        ctx.beginPath();
        ctx.moveTo(a1[0], a1[1]);
        ctx.lineTo(b1[0], b1[1]);
        ctx.stroke();
        const a2 = toMini(0, g);
        const b2 = toMini(MAX_GRID_SIZE - 1, g);
        ctx.beginPath();
        ctx.moveTo(a2[0], a2[1]);
        ctx.lineTo(b2[0], b2[1]);
        ctx.stroke();
      }
      for (const tr of eng.trains || []) {
        const [tx, ty] = toMini(tr.x, tr.y);
        ctx.fillStyle = "#FEF08A";
        ctx.beginPath();
        ctx.arc(tx, ty, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const mt of eng.metros || []) {
        const [tx, ty] = toMini(mt.x, mt.y);
        ctx.fillStyle = "#22D3EE";
        ctx.beginPath();
        ctx.arc(tx, ty, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      const camCenter = this.screenToGridFloat(this.W * 0.5, this.H * 0.46, game2.camera, this.H, this.W);
      const tl = this.screenToGridFloat(0, 0, game2.camera, this.H, this.W);
      const br = this.screenToGridFloat(this.W, this.H, game2.camera, this.H, this.W);
      const [vcx, vcy] = toMini(
        Math.max(0, Math.min(MAX_GRID_SIZE - 1, camCenter.x)),
        Math.max(0, Math.min(MAX_GRID_SIZE - 1, camCenter.y))
      );
      const [p1x, p1y] = toMini(tl.x, tl.y);
      const [p2x, p2y] = toMini(br.x, br.y);
      const vw = Math.max(12, Math.min(mapW - 8, Math.abs(p2x - p1x) * 0.72));
      const vh = Math.max(8, Math.min(mapH - 8, Math.abs(p2y - p1y) * 0.72));
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(vcx - vw * 0.5, vcy - vh * 0.5, vw, vh);
      this.minimapRect = { x: mapX, y: mapY, w: mapW, h: mapH, cx, cy, tw, th };
      const bY = y + h - 24;
      const bW = Math.floor((w - 22) / 3);
      const navs = [
        { txt: "\uFF0D", id: "\u7F29\u5C0F", fn: () => game2.zoomBy(-0.18) },
        { txt: "\u5168\u89C8", id: "\u5C0F\u5730\u56FE\u5168\u89C8", fn: () => game2.fitCity() },
        { txt: "\uFF0B", id: "\u653E\u5927", fn: () => game2.zoomBy(0.18) }
      ];
      navs.forEach((nv, i) => {
        const bx = x + 7 + i * (bW + 4);
        roundRect(ctx, bx, bY, bW, 19, 6);
        ctx.fillStyle = "rgba(30, 41, 59, 0.94)";
        ctx.fill();
        ctx.strokeStyle = "rgba(125, 211, 252, 0.35)";
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = "#E0F2FE";
        ctx.font = `800 10px ${FONT}`;
        ctx.fillText(nv.txt, bx + bW / 2, bY + 10);
        this._addBtn(bx, bY, bW, 19, nv.id, nv.fn);
      });
      ctx.restore();
    }
    // 天际线2风格全宽底部深色玻璃管理栏（左侧人口/幸福/财政/RCI竖条 + 中央10类横向建造坞 + 右侧速度与昼夜控制）
    _renderLandscapeBottomBar(ctx, game2, H) {
      var _a, _b, _c, _d, _e, _f;
      const W = this.W;
      const eng = game2.engine;
      const st = eng.stats;
      const barH = 54;
      const barY = H - barH - 8;
      const barX = 10;
      const barW = W - 20;
      ctx.save();
      ctx.fillStyle = "rgba(2, 6, 23, 0.36)";
      roundRect(ctx, barX, barY + 3, barW, barH, 14);
      ctx.fill();
      const dockG = ctx.createLinearGradient(barX, barY, barX, barY + barH);
      dockG.addColorStop(0, "rgba(20, 31, 52, 0.94)");
      dockG.addColorStop(1, "rgba(11, 18, 33, 0.96)");
      roundRect(ctx, barX, barY, barW, barH, 14);
      ctx.fillStyle = dockG;
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.42)";
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      roundRect(ctx, barX + 14, barY + 1, barW - 28, 1.5, 1);
      ctx.fill();
      const lvNum = eng.displayLevel || eng.mayorTier || 1;
      const lx = barX + 24;
      const ly = barY + barH / 2;
      const grad = ctx.createRadialGradient(lx - 4, ly - 4, 2, lx, ly, 18);
      grad.addColorStop(0, "#F472B6");
      grad.addColorStop(1, "#7E22CE");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FCE7F3";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 13px ${FONT}`;
      ctx.fillText(`L${lvNum}`, lx, ly + 0.5);
      this._addBtn(lx - 18, ly - 18, 36, 36, "\u4EFB\u52A1", () => game2.openOverlay("quests"));
      const tx1 = barX + 48;
      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 12.5px ${FONT}`;
      ctx.fillText(`\u{1F465} ${Math.round(game2.displayPop).toLocaleString()}`, tx1, barY + 17);
      const hVal = st.happiness;
      const emoji = hVal >= 75 ? "\u{1F60A}" : hVal >= 55 ? "\u{1F610}" : "\u{1F621}";
      ctx.fillStyle = hVal >= 75 ? "#4ADE80" : hVal >= 55 ? "#FACC15" : "#FB923C";
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(`${emoji} ${hVal}%`, tx1, barY + 37);
      const tx2 = tx1 + 78;
      const cashTxt = `$${Math.round(game2.displayCash).toLocaleString()}`;
      ctx.fillStyle = eng.cash < 0 ? "#F87171" : "#FDE047";
      ctx.font = `800 12.5px ${FONT}`;
      ctx.fillText(`\u{1FA99} ${cashTxt}`, tx2, barY + 17, 94);
      const net = st.netIncome || 0;
      ctx.fillStyle = net >= 0 ? "#4ADE80" : "#F87171";
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(`${net >= 0 ? "+" : "-"}$${Math.abs(net)}/\u65E5`, tx2, barY + 37);
      this._addBtn(tx2 - 4, barY + 4, 96, barH - 8, "\u8D22\u653F\u72B6\u6001", () => game2.openOverlay("policy"));
      const rciX = tx2 + 94;
      const rciBars = [
        { lbl: "R", val: (_b = (_a = st.demand) == null ? void 0 : _a.R) != null ? _b : 50, col: "#10B981" },
        { lbl: "C", val: (_d = (_c = st.demand) == null ? void 0 : _c.C) != null ? _d : 45, col: "#3B82F6" },
        { lbl: "I", val: (_f = (_e = st.demand) == null ? void 0 : _e.I) != null ? _f : 50, col: "#F59E0B" }
      ];
      rciBars.forEach((rb, idx) => {
        const bx = rciX + idx * 14;
        const pct = Math.max(0.14, Math.min(1, (rb.val + 60) / 160));
        roundRect(ctx, bx, barY + 9, 10, 26, 3);
        ctx.fillStyle = "rgba(30, 41, 59, 0.95)";
        ctx.fill();
        const bh = Math.max(4, Math.round(26 * pct));
        roundRect(ctx, bx, barY + 9 + (26 - bh), 10, bh, 3);
        ctx.fillStyle = rb.col;
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#CBD5E1";
        ctx.font = `800 8.5px ${FONT}`;
        ctx.fillText(rb.lbl, bx + 5, barY + 44);
      });
      this._addBtn(rciX - 2, barY + 4, 44, barH - 8, "RCI\u9700\u6C42", () => game2.openRules("rci"));
      const dockItems = [
        { id: "road", icon: "\u{1F6E3}", name: "\u9053\u8DEF", btnLabel: "\u9053\u8DEF\u6309\u94AE", fn: () => game2.buildPanel === "road" ? game2.closeBuildPanel() : game2.openBuildPanel("road", "road") },
        { id: "transit", icon: "\u{1F686}", name: "\u8F68\u4EA4", btnLabel: "\u8F68\u4EA4\u6309\u94AE", fn: () => game2.buildPanel === "transit" ? game2.closeBuildPanel() : game2.openBuildPanel("transit", "rail_track") },
        { id: "zones", icon: "\u{1F3D8}", name: "\u5206\u533A", btnLabel: "\u4F4F\u5B85\u6309\u94AE", fn: () => game2.buildPanel === "zones" ? game2.closeBuildPanel() : game2.openBuildPanel("zones", "residential") },
        { id: "power", icon: "\u26A1", name: "\u7535\u529B", btnLabel: "\u8D44\u6E90:\u7535\u529B", fn: () => game2.buildPanel === "power" ? game2.closeBuildPanel() : game2.openBuildPanel("power", "wind_turbine") },
        { id: "water", icon: "\u{1F4A7}", name: "\u6C34\u6E90", btnLabel: "\u8D44\u6E90:\u6C34\u6E90", fn: () => game2.buildPanel === "water" ? game2.closeBuildPanel() : game2.openBuildPanel("water", "water_tower") },
        { id: "services", icon: "\u{1F3E5}", name: "\u670D\u52A1", btnLabel: "\u5206\u7C7B:\u516C\u5171\u670D\u52A1", fn: () => game2.buildPanel === "services" ? game2.closeBuildPanel() : game2.openBuildPanel("services") },
        { id: "leisure", icon: "\u{1F333}", name: "\u6587\u5A31", btnLabel: "\u5206\u7C7B:\u516C\u56ED\u6587\u5A31", fn: () => game2.buildPanel === "leisure" ? game2.closeBuildPanel() : game2.openBuildPanel("leisure") },
        { id: "landmarks", icon: "\u{1F5FC}", name: "\u5730\u6807", btnLabel: "\u5206\u7C7B:\u57CE\u5E02\u5730\u6807", fn: () => game2.buildPanel === "landmarks" ? game2.closeBuildPanel() : game2.openBuildPanel("landmarks") },
        { id: "expand", icon: "\u{1F5FA}", name: "\u6269\u5730", btnLabel: "\u5206\u7C7B:\u6269\u5EFA\u9886\u571F", fn: () => game2.buildPanel === "expand" ? game2.closeBuildPanel() : game2.openExpandMode() },
        { id: "bulldoze", icon: "\u{1F69C}", name: "\u62C6\u9664", btnLabel: "\u5206\u7C7B:\u62C6\u9664\u6A21\u5F0F", fn: () => game2.buildPanel === "bulldoze" ? game2.closeBuildPanel() : game2.openBuildPanel("bulldoze") }
      ];
      const leftEnd = rciX + 50;
      const rightStart = barX + barW - 186;
      const dockAvail = Math.max(260, rightStart - leftEnd - 12);
      const gap = dockAvail > 500 ? 6 : 4;
      const btnW = Math.min(52, Math.floor((dockAvail - gap * (dockItems.length - 1)) / dockItems.length));
      const totalDockW = dockItems.length * btnW + (dockItems.length - 1) * gap;
      const dockStartX = leftEnd + Math.floor((dockAvail - totalDockW) / 2);
      dockItems.forEach((it, idx) => {
        const bx = dockStartX + idx * (btnW + gap);
        const by = barY + 6;
        const bh = barH - 12;
        const active = game2.buildPanel === it.id;
        roundRect(ctx, bx, by, btnW, bh, 9);
        ctx.fillStyle = active ? it.id === "bulldoze" ? "rgba(220, 38, 38, 0.92)" : "rgba(14, 165, 233, 0.9)" : "rgba(30, 41, 59, 0.88)";
        ctx.fill();
        ctx.strokeStyle = active ? "#E0F2FE" : "rgba(148, 163, 184, 0.24)";
        ctx.lineWidth = active ? 1.6 : 1;
        ctx.stroke();
        if (active) {
          roundRect(ctx, bx + 8, by + 1.5, btnW - 16, 2.4, 1.2);
          ctx.fillStyle = it.id === "bulldoze" ? "#FCA5A5" : "#BAE6FD";
          ctx.fill();
        }
        ctx.textAlign = "center";
        ctx.font = `700 ${btnW >= 44 ? 17 : 15}px ${FONT}`;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(it.icon, bx + btnW / 2, by + 15);
        ctx.font = `700 9.5px ${FONT}`;
        ctx.fillStyle = active ? "#FFFFFF" : "#CBD5E1";
        ctx.fillText(it.name, bx + btnW / 2, by + bh - 8);
        this._uiRects[`btn:${it.id}`] = { x: bx, y: by, w: btnW, h: bh };
        this._addBtn(bx, by, btnW, bh, it.btnLabel, it.fn);
      });
      const spdBtns = [
        { s: 0, txt: "\u23F8", id: "\u901F\u5EA6:\u6682\u505C" },
        { s: 1, txt: "1\xD7", id: "\u901F\u5EA6:1x" },
        { s: 2, txt: "2\xD7", id: "\u901F\u5EA6:2x" },
        { s: 3, txt: "3\xD7", id: "\u901F\u5EA6:3x" }
      ];
      const sx0 = barX + barW - 180;
      spdBtns.forEach((sb, i) => {
        const bx = sx0 + i * 28;
        const by = barY + 12;
        const active = eng.speed === sb.s;
        roundRect(ctx, bx, by, 25, 30, 7);
        ctx.fillStyle = active ? "#0EA5E9" : "rgba(30, 41, 59, 0.92)";
        ctx.fill();
        ctx.strokeStyle = active ? "#E0F2FE" : "rgba(148, 163, 184, 0.25)";
        ctx.lineWidth = active ? 1.5 : 1;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 10.5px ${FONT}`;
        ctx.fillText(sb.txt, bx + 12.5, by + 15.5);
        this._addBtn(bx, by, 25, 30, sb.id, () => game2.setSpeed(sb.s));
      });
      const dayX = sx0 + 116;
      roundRect(ctx, dayX, barY + 12, 58, 30, 8);
      ctx.fillStyle = "rgba(30, 41, 59, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();
      const lIcon = eng.lightingMode === "dusk" ? "\u{1F319}" : eng.lightingMode === "auto" ? "\u{1F504}" : "\u2600";
      ctx.textAlign = "center";
      ctx.fillStyle = "#F8FAFC";
      ctx.font = `800 10.5px ${FONT}`;
      ctx.fillText(`${lIcon} D${eng.day}`, dayX + 29, barY + 27.5);
      this._addBtn(dayX, barY + 12, 58, 30, "\u663C\u591C", () => game2.cycleLighting());
      ctx.restore();
    }
    // 宽屏模块化建造抽屉（左侧直线/曲线+标高工具选项面板 + 右侧全横向建筑资产货架！）
    _renderLandscapeBuildDrawer(ctx, game2, H) {
      const W = this.W;
      const panel = game2.buildPanel;
      const listIds = PANEL_FACILITIES[panel] || [];
      const eng = game2.engine;
      const drawerH = 82;
      const drawerY = H - 62 - drawerH - 8;
      const drawerX = 14;
      const drawerW = W - 28;
      const showToolOpts = panel === "road" || panel === "transit";
      ctx.save();
      if (showToolOpts && !game2.pendingRoad && !game2.pendingPlacement) {
        const selDef = FACILITY_MAP[game2.selectedFacility] || {};
        const tipStr = selDef.isTrack ? `\u{1F686} \u62D6\u62FD\u94FA\u8BBE${selDef.name || "\u8F68\u9053"} \xB7 \u8FDE\u901A \u22652 \u683C\u5373\u81EA\u52A8\u53D1\u8F66 \xB7 \u652F\u6301\u76F4\u7EBF/\u66F2\u7EBF\u3001\u8DE8\u6CB3\u6865\u4E0E\u5347\u964D\u6807\u9AD8` : selDef.isRoad ? `\u{1F6E3} \u62D6\u62FD\u94FA\u8BBE${selDef.name || "\u9053\u8DEF"} \xB7 \u652F\u6301\u76F4\u7EBF/\u66F2\u7EBF\u3001\u8DE8\u6CB3\u5927\u6865\u4E0E\u9AD8\u67B6\u5FEB\u901F\u8DEF` : `\u{1F689} \u70B9\u51FB\u5730\u56FE\u9009\u62E9\u4F4D\u7F6E\u9884\u89C8\u5E76\u786E\u8BA4\u5EFA\u9020${selDef.name || "\u4EA4\u901A\u67A2\u7EBD"}`;
        ctx.font = `700 10.5px ${FONT}`;
        const twPill = Math.min(drawerW - 24, ctx.measureText(tipStr).width + 26);
        const txPill = Math.floor((W - twPill) / 2);
        const tyPill = drawerY - 28;
        roundRect(ctx, txPill, tyPill, twPill, 22, 11);
        ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
        ctx.fill();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.42)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = "#E0F2FE";
        ctx.fillText(tipStr, txPill + twPill / 2, tyPill + 11.5, twPill - 16);
      }
      roundRect(ctx, drawerX, drawerY, drawerW, drawerH, 14);
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
      ctx.lineWidth = 1.3;
      ctx.stroke();
      let shelfX = drawerX + 12;
      if (showToolOpts) {
        const optW = 196;
        roundRect(ctx, drawerX + 8, drawerY + 7, optW, drawerH - 14, 10);
        ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
        ctx.fill();
        ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
        ctx.lineWidth = 1;
        ctx.stroke();
        const modes = [
          { id: "straight", txt: "\u2501 \u76F4\u7EBF", lbl: "\u5DE5\u5177:\u76F4\u7EBF" },
          { id: "curve", txt: "\u256D \u66F2\u7EBF", lbl: "\u5DE5\u5177:\u66F2\u7EBF" }
        ];
        modes.forEach((m, i) => {
          const mx = drawerX + 14 + i * 94;
          const my = drawerY + 13;
          const active = game2.networkToolMode === m.id;
          roundRect(ctx, mx, my, 88, 25, 7);
          ctx.fillStyle = active ? "#0EA5E9" : "rgba(15, 23, 42, 0.85)";
          ctx.fill();
          ctx.strokeStyle = active ? "#E0F2FE" : "rgba(148, 163, 184, 0.3)";
          ctx.lineWidth = active ? 1.4 : 1;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = "#FFFFFF";
          ctx.font = `800 10.5px ${FONT}`;
          ctx.fillText(m.txt, mx + 44, my + 13);
          this._addBtn(mx, my, 88, 25, m.lbl, () => game2.setNetworkToolMode(m.id));
        });
        const ey = drawerY + 44;
        const elev = game2.networkElevation || 0;
        const elevTxt = elev > 0 ? `+${elev}m \u9AD8\u67B6` : elev < 0 ? `${elev}m \u5730\u4E0B` : "0m \u5730\u9762";
        const elevCol = elev > 0 ? "#06B6D4" : elev < 0 ? "#818CF8" : "#94A3B8";
        roundRect(ctx, drawerX + 14, ey, 34, 24, 7);
        ctx.fillStyle = elev > -10 ? "#334155" : "rgba(15,23,42,0.5)";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `900 12px ${FONT}`;
        ctx.fillText("\u2193", drawerX + 31, ey + 12.5);
        this._addBtn(drawerX + 14, ey, 34, 24, "\u6807\u9AD8\u964D\u4F4E", () => game2.adjustElevation(-1), elev <= -10);
        roundRect(ctx, drawerX + 52, ey, 108, 24, 7);
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.fill();
        ctx.strokeStyle = elevCol;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = elevCol;
        ctx.font = `800 10.5px ${FONT}`;
        ctx.fillText(elevTxt, drawerX + 106, ey + 12.5);
        roundRect(ctx, drawerX + 164, ey, 34, 24, 7);
        ctx.fillStyle = elev < 10 ? "#334155" : "rgba(15,23,42,0.5)";
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `900 12px ${FONT}`;
        ctx.fillText("\u2191", drawerX + 181, ey + 12.5);
        this._addBtn(drawerX + 164, ey, 34, 24, "\u6807\u9AD8\u5347\u9AD8", () => game2.adjustElevation(1), elev >= 10);
        shelfX = drawerX + optW + 18;
      }
      const shelfW = drawerX + drawerW - shelfX - 46;
      const gap = 8;
      const cardW = Math.min(126, Math.floor((shelfW - gap * Math.max(0, listIds.length - 1)) / Math.max(1, listIds.length)));
      listIds.forEach((facId, idx) => {
        const fac = FACILITY_MAP[facId];
        if (!fac) return;
        const x = shelfX + idx * (cardW + gap);
        const locked = fac.tier > eng.mayorTier;
        const selected = game2.selectedFacility === facId;
        roundRect(ctx, x, drawerY + 7, cardW, drawerH - 14, 10);
        ctx.fillStyle = selected ? "rgba(14, 165, 233, 0.28)" : "rgba(30, 41, 59, 0.9)";
        ctx.fill();
        ctx.strokeStyle = selected ? "#38BDF8" : "rgba(148, 163, 184, 0.28)";
        ctx.lineWidth = selected ? 2.2 : 1;
        ctx.stroke();
        this._drawFacilityCardThumb(ctx, facId, x + cardW / 2, drawerY + 30, cardW - 14, 40, locked);
        ctx.textAlign = "center";
        ctx.fillStyle = locked ? "#94A3B8" : "#F8FAFC";
        ctx.font = `800 10.5px ${FONT}`;
        ctx.fillText(
          locked ? `\u{1F512}Lv.${fac.tier} ${fac.short}` : `${fac.short} $${fac.cost}`,
          x + cardW / 2,
          drawerY + drawerH - 15,
          cardW - 8
        );
        this._uiRects[`fac:${facId}`] = { x, y: drawerY + 7, w: cardW, h: drawerH - 14 };
        this._addBtn(
          x,
          drawerY + 7,
          cardW,
          drawerH - 14,
          `\u8BBE\u65BD:${fac.short}`,
          () => game2.selectFacility(facId),
          false,
          !locked && !fac.isRoad && !fac.isTrack ? { dragFacilityId: facId } : null
        );
      });
      this._drawCloseBtn(ctx, drawerX + drawerW - 38, drawerY + 26, () => game2.closeBuildPanel());
      ctx.restore();
    }
    _renderLandscapeExpansionDrawer(ctx, game2, H) {
      const W = this.W;
      const eng = game2.engine;
      const st = eng.stats;
      const drawerH = 84;
      const drawerY = H - 62 - drawerH - 8;
      const drawerX = 14;
      const drawerW = W - 28;
      const adjacent = eng.getExpandableSectors({ adjacentOnly: true }).slice(0, 6);
      ctx.save();
      roundRect(ctx, drawerX, drawerY, drawerW, drawerH, 14);
      ctx.fillStyle = "rgba(6, 78, 59, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "#34D399";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#ECFDF5";
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(`\u{1F5FA} 48\xD748 \u9886\u571F\u6269\u5EFA`, drawerX + 14, drawerY + 24);
      ctx.fillStyle = "#A7F3D0";
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(`\u5DF2\u89E3\u9501 ${st.unlockedSectors}/${st.totalSectors} \u533A`, drawerX + 14, drawerY + 46);
      ctx.fillText(`${st.unlockedTiles} / 2,304 \u683C`, drawerX + 14, drawerY + 64);
      if (!adjacent.length) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#FEF08A";
        ctx.font = `800 15px ${FONT}`;
        ctx.fillText("\u{1F3C6} \u606D\u559C\u5E02\u957F\uFF0148\xD748 \u5168\u57CE 36 \u4E2A\u884C\u653F\u533A\u5DF2\u5168\u90E8\u89E3\u9501\uFF01", drawerX + drawerW / 2 + 40, drawerY + drawerH / 2);
      } else {
        const startX = drawerX + 142;
        const availW = drawerW - 190;
        const gap = 8;
        const cw = Math.min(132, Math.floor((availW - gap * (adjacent.length - 1)) / adjacent.length));
        adjacent.forEach((item, idx) => {
          const sec = item.def;
          const x = startX + idx * (cw + gap);
          roundRect(ctx, x, drawerY + 8, cw, drawerH - 16, 10);
          ctx.fillStyle = item.ok ? "rgba(15, 23, 42, 0.88)" : "rgba(15, 23, 42, 0.56)";
          ctx.fill();
          ctx.strokeStyle = item.ok ? "#4ADE80" : "#64748B";
          ctx.lineWidth = item.ok ? 1.8 : 1;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.font = `700 18px ${FONT}`;
          ctx.fillText(sec.badge, x + cw / 2, drawerY + 24);
          ctx.fillStyle = "#F8FAFC";
          ctx.font = `800 10.5px ${FONT}`;
          ctx.fillText(sec.name, x + cw / 2, drawerY + 44, cw - 8);
          ctx.fillStyle = item.ok ? "#4ADE80" : "#FBBF24";
          ctx.font = `800 10px ${FONT}`;
          ctx.fillText(item.ok ? `\u{1F513} $${sec.cost}` : eng.mayorTier < sec.reqTier ? `\u{1F512} Lv.${sec.reqTier}` : `\u{1F512} $${sec.cost}`, x + cw / 2, drawerY + 61);
          this._addBtn(
            x,
            drawerY + 8,
            cw,
            drawerH - 16,
            `\u6258\u76D8\u6269\u5730:${sec.id}`,
            () => game2.selectExpansionSector(sec.sx, sec.sy, { focus: true })
          );
        });
      }
      this._drawCloseBtn(ctx, drawerX + drawerW - 38, drawerY + 27, () => game2.closeBuildPanel());
      ctx.restore();
    }
    _drawFacilityCardThumb(ctx, facId, cx, cy, maxW, maxH, locked) {
      ctx.save();
      if (locked) ctx.globalAlpha = 0.45;
      if (facId === "avenue") {
        this._drawMiniRoadIcon(ctx, cx, cy, true);
      } else if (facId === "highway") {
        this._drawMiniTransitIcon(ctx, cx, cy, "highway");
      } else if (facId === "metro_track" || facId === "rail_track" || facId === "metro_station" || facId === "rail_hub") {
        this._drawMiniTransitIcon(ctx, cx, cy, facId);
      } else {
        const spKey = facId === "road" ? "icon_road" : resolveBuildingSpriteKey({ id: facId, level: 1 });
        const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
        if (sp) {
          const sc = Math.min(maxW / sp.w, maxH / sp.h);
          const iw = sp.w * sc;
          const ih = sp.h * sc;
          ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, cx - iw / 2, cy - ih / 2, iw, ih);
        } else if (facId === "road") {
          this._drawMiniRoadIcon(ctx, cx, cy, false);
        }
      }
      ctx.restore();
    }
    _drawMiniTransitIcon(ctx, cx, cy, kind) {
      ctx.save();
      if (kind === "highway") {
        ctx.beginPath();
        ctx.moveTo(cx - 24, cy + 4);
        ctx.lineTo(cx, cy - 10);
        ctx.lineTo(cx + 24, cy + 4);
        ctx.lineTo(cx, cy + 16);
        ctx.closePath();
        ctx.fillStyle = "#475569";
        ctx.fill();
        ctx.strokeStyle = "#F97316";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy + 8);
        ctx.lineTo(cx + 12, cy - 4);
        ctx.stroke();
        ctx.strokeStyle = "#F8FAFC";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(cx - 16, cy + 4);
        ctx.lineTo(cx + 8, cy - 8);
        ctx.moveTo(cx - 8, cy + 12);
        ctx.lineTo(cx + 16, cy);
        ctx.stroke();
      } else if (kind === "metro_track" || kind === "rail_track") {
        const isMetro = kind === "metro_track";
        const x0 = cx - 21;
        const y0 = cy + 9;
        const x1 = cx + 21;
        const y1 = cy - 9;
        const dx = x1 - x0;
        const dy = y1 - y0;
        const L = Math.hypot(dx, dy);
        const px = -dy / L;
        const py = dx / L;
        if (isMetro) {
          ctx.fillStyle = "#94A3B8";
          ctx.fillRect(cx - 12, cy + 4, 3.8, 12);
          ctx.fillRect(cx + 8, cy - 4, 3.8, 12);
          ctx.strokeStyle = "#E2E8F0";
          ctx.lineWidth = 11;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
          ctx.strokeStyle = "#06B6D4";
          ctx.lineWidth = 8.4;
          ctx.stroke();
          ctx.strokeStyle = "#334155";
          ctx.lineWidth = 6.2;
          ctx.stroke();
        } else {
          ctx.strokeStyle = "#7D756A";
          ctx.lineWidth = 12.5;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
          ctx.strokeStyle = "#C2B9AC";
          ctx.lineWidth = 10;
          ctx.stroke();
        }
        ctx.strokeStyle = isMetro ? "#94A3B8" : "#5C402D";
        ctx.lineWidth = 1.8;
        ctx.lineCap = "butt";
        for (let i = 1; i <= 7; i++) {
          const f = i / 8;
          const tx = x0 + dx * f;
          const ty = y0 + dy * f;
          ctx.beginPath();
          ctx.moveTo(tx - px * 4.5, ty - py * 4.5);
          ctx.lineTo(tx + px * 4.5, ty + py * 4.5);
          ctx.stroke();
        }
        ctx.strokeStyle = "#F8FAFC";
        ctx.lineWidth = 1.4;
        ctx.lineCap = "round";
        for (const side of [-2.4, 2.4]) {
          ctx.beginPath();
          ctx.moveTo(x0 + px * side, y0 + py * side);
          ctx.lineTo(x1 + px * side, y1 + py * side);
          ctx.stroke();
        }
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy + 1.5);
        ctx.lineTo(cx + 8, cy - 5.3);
        ctx.stroke();
        ctx.strokeStyle = isMetro ? "#06B6D4" : "#2563EB";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#FEF08A";
        ctx.beginPath();
        ctx.arc(cx + 8, cy - 5.3, 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "metro_station") {
        isoBox(ctx, cx, cy + 12, 20, 10, 4, "#CBD5E1", "#64748B", "#475569");
        isoBox(ctx, cx, cy + 5, 18, 9, 6, "#F8FAFC", "#0284C7", "#0369A1", "#06B6D4");
        ctx.fillStyle = "#67E8F9";
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy - 1);
        ctx.quadraticCurveTo(cx, cy - 14, cx + 18, cy - 1);
        ctx.lineTo(cx, cy + 7);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#0E7490";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = "#0284C7";
        ctx.beginPath();
        ctx.arc(cx + 14, cy - 6, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.font = `900 6px ${FONT}`;
        ctx.fillText("M", cx + 14, cy - 5.8);
      } else if (kind === "rail_hub") {
        isoBox(ctx, cx, cy + 13, 22, 11, 5, "#E2E8F0", "#94A3B8", "#64748B");
        isoBox(ctx, cx, cy + 7, 19, 9, 8, "#CBD5E1", "#E2DDD2", "#B8B2A6", "#475569");
        ctx.fillStyle = "#7DD3FC";
        ctx.beginPath();
        ctx.moveTo(cx - 19, cy - 1);
        ctx.quadraticCurveTo(cx, cy - 15, cx + 19, cy - 1);
        ctx.lineTo(cx, cy + 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#1E3A5F";
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = "#FEF9C3";
        ctx.beginPath();
        ctx.arc(cx, cy - 6, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#D97706";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();
    }
    _renderUtilitySupplyBar(ctx, game2, eng, kind, y) {
      const isPow = kind === "power";
      const supply = isPow ? eng.stats.powerSupply : eng.stats.waterSupply;
      const demand = isPow ? eng.stats.powerDemand : eng.stats.waterDemand;
      let previewDelta = 0;
      const pp = game2.pendingPlacement;
      if (pp) {
        const def = FACILITY_MAP[pp.facilityId];
        const chk = game2.checkBlueprintPlacement(pp.x, pp.y, pp.facilityId);
        if (def && chk.ok) {
          if (isPow && def.powerGen) previewDelta = def.powerGen;
          if (!isPow && def.waterGen) previewDelta = def.waterGen + (chk.waterfrontBonus ? def.waterfrontBonusGen || 0 : 0);
        }
      }
      const effSupply = supply + previewDelta;
      const ok = effSupply >= demand && effSupply > 0;
      const bw = 286;
      const bx = (this.W - bw) / 2;
      roundRect(ctx, this.W / 2 - 58, y - 18, 116, 22, 8);
      ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(isPow ? "\u7535 \u529B" : "\u4F9B \u6C34", this.W / 2, y - 7);
      roundRect(ctx, bx, y + 6, bw, 46, 12);
      ctx.fillStyle = "rgba(42, 74, 118, 0.92)";
      ctx.fill();
      ctx.strokeStyle = ok ? "#4ADE80" : "#F87171";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#E2E8F0";
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText("\u9700\u6C42", bx + 14, y + 29);
      const barX = bx + 48;
      const barW = 166;
      const barY = y + 21;
      roundRect(ctx, barX, barY, barW, 16, 8);
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.fill();
      const ratio = demand <= 0 ? effSupply > 0 ? 1 : 0 : Math.min(1, effSupply / Math.max(1, demand));
      if (ratio > 0) {
        roundRect(ctx, barX, barY, Math.max(16, barW * ratio), 16, 8);
        ctx.fillStyle = ok ? "#22C55E" : "#F59E0B";
        ctx.fill();
      }
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(`${effSupply} / ${Math.max(demand, 3)}`, barX + barW / 2, barY + 8.5);
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText(ok ? "\u{1F60A}" : "\u{1F621}", bx + bw - 48, y + 29);
      ctx.fillStyle = ok ? "#86EFAC" : "#FCA5A5";
      ctx.font = `800 11px ${FONT}`;
      ctx.fillText(ok ? "+0%" : "-25%", bx + bw - 20, y + 29);
    }
    // ============ 4. 全屏地图底部极简悬浮 UI（左下任务条 + 右下竖排白框 3D 按钮，彻底告别黑底 Dock！） ============
    _renderBottomFloatingUI(ctx, game2, H) {
      const eng = game2.engine;
      const unlocked = game2.guideline.getUnlockedButtons();
      const btns = [];
      if (unlocked.services) {
        btns.push({ id: "services_menu", label: "\u670D\u52A1\u6309\u94AE", sub: "\u5E02\u653F", sprite: null, emoji: "\u{1F3DB}", fn: () => game2.openBuildPanel("services_menu") });
      }
      if (unlocked.zones) {
        btns.push({ id: "zones", label: "\u4F4F\u5B85\u6309\u94AE", sub: "\u4F4F\u5B85", sprite: "icon_house", emoji: "\u{1F3E0}", fn: () => game2.openBuildPanel("zones", "residential") });
      }
      if (unlocked.road) {
        btns.push({ id: "road", label: "\u9053\u8DEF\u6309\u94AE", sub: "\u9053\u8DEF", sprite: "icon_road", emoji: "\u{1F6E3}", fn: () => game2.openBuildPanel("road", "road") });
      }
      const size = 60;
      const rx = LOGICAL_W - size - 14;
      const ordered = [];
      if (unlocked.road) ordered.push(btns.find((b) => b.id === "road"));
      if (unlocked.zones) ordered.push(btns.find((b) => b.id === "zones"));
      if (unlocked.services) ordered.push(btns.find((b) => b.id === "services_menu"));
      const startY = H - 28 - ordered.length * (size + 10) + 10;
      ordered.forEach((b, idx) => {
        const y = startY + idx * (size + 10);
        ctx.fillStyle = "rgba(15, 23, 42, 0.34)";
        roundRect(ctx, rx, y + 4, size, size, 14);
        ctx.fill();
        const bgG = ctx.createLinearGradient(rx, y, rx, y + size);
        bgG.addColorStop(0, "#FFFFFF");
        bgG.addColorStop(1, "#DCEEFF");
        roundRect(ctx, rx, y, size, size, 14);
        ctx.fillStyle = bgG;
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        const sp = b.sprite && this.assets ? this.assets.getSprite(b.sprite) : null;
        if (sp) {
          const iw = 44;
          const ih = iw * (sp.h / sp.w);
          ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, rx + (size - iw) / 2, y + (size - ih) / 2, iw, ih);
        } else {
          ctx.textAlign = "center";
          ctx.font = `700 30px ${FONT}`;
          ctx.fillText(b.emoji, rx + size / 2, y + size / 2 + 1);
        }
        this._uiRects[`btn:${b.id}`] = { x: rx, y, w: size, h: size };
        this._addBtn(rx, y, size, size, b.label, b.fn);
      });
      if (!game2.guideline.active) {
        const quests = eng.getQuestStates();
        const claimable = quests.find((q) => q.canClaim);
        const activeQ = claimable || quests.find((q) => !q.claimed);
        if (activeQ) {
          const pillY = H - 84;
          const pillW = 248;
          roundRect(ctx, 14, pillY, pillW, 44, 22);
          ctx.fillStyle = claimable ? "rgba(6, 95, 70, 0.94)" : "rgba(15, 29, 52, 0.84)";
          ctx.fill();
          ctx.strokeStyle = claimable ? "#4ADE80" : "rgba(255,255,255,0.45)";
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = "#0EA5E9";
          ctx.beginPath();
          ctx.arc(36, pillY + 22, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.textAlign = "center";
          ctx.font = `700 15px ${FONT}`;
          ctx.fillText(claimable ? "\u{1F381}" : "\u{1F4B5}", 36, pillY + 23);
          ctx.textAlign = "left";
          ctx.fillStyle = "#FFFFFF";
          ctx.font = `800 12.5px ${FONT}`;
          ctx.fillText(
            claimable ? `\u9886\u53D6\uFF1A${activeQ.title} +$${activeQ.reward}` : `${activeQ.title} (${activeQ.progressText})`,
            60,
            pillY + 22,
            pillW - 72
          );
          this._addBtn(14, pillY, pillW, 44, "\u4EFB\u52A1\u80F6\u56CA", () => game2.openOverlay("quests"));
        }
      }
    }
    // ============ 5. 浅天蓝「基础资源 / 市政设施」圆角弹出菜单（1:1 复刻视频 00:48 & 01:01） ============
    _renderServicesPopover(ctx, game2, H) {
      var _a;
      const px = 22;
      const pw = LOGICAL_W - 104;
      const inGuide = game2.guideline.active;
      const stepId = (_a = game2.guideline.currentStep) == null ? void 0 : _a.id;
      const showAllCats = !inGuide || stepId === "visit" || stepId === "finale";
      const ph = showAllCats ? 320 : 210;
      const py = H - ph - 34;
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
      roundRect(ctx, px, py + 5, pw, ph, 18);
      ctx.fill();
      roundRect(ctx, px, py, pw, ph, 18);
      ctx.fillStyle = "rgba(214, 240, 255, 0.96)";
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#334155";
      ctx.font = `800 14px ${FONT}`;
      ctx.fillText("\u57FA\u7840\u8D44\u6E90", px + 18, py + 24);
      const basicItems = [
        { id: "power", name: "\u7535\u529B", icon: "\u26A1", col: "#EF4444", unlocked: true },
        { id: "water", name: "\u6C34\u6E90", icon: "\u{1F4A7}", col: "#0EA5E9", unlocked: !inGuide || stepId !== "power" }
      ];
      basicItems.forEach((it, idx) => {
        if (!it.unlocked) return;
        const cx = px + 56 + idx * 96;
        const cy = py + 84;
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.font = `700 28px ${FONT}`;
        ctx.fillStyle = it.col;
        ctx.fillText(it.icon, cx, cy + 1);
        ctx.fillStyle = "#1E293B";
        ctx.font = `700 12px ${FONT}`;
        ctx.fillText(it.name, cx, cy + 44);
        this._uiRects[`svc:${it.id}`] = { x: cx - 32, y: cy - 32, w: 64, h: 84 };
        this._addBtn(
          cx - 34,
          cy - 34,
          68,
          86,
          `\u8D44\u6E90:${it.name}`,
          () => game2.openBuildPanel(it.id, it.id === "power" ? "wind_turbine" : "water_tower")
        );
      });
      if (showAllCats) {
        ctx.textAlign = "left";
        ctx.fillStyle = "#334155";
        ctx.font = `800 14px ${FONT}`;
        ctx.fillText("\u57CE\u5E02\u5EFA\u8BBE\u4E0E\u8F68\u4EA4\u5DE5\u5177", px + 18, py + 150);
        const more = [
          { id: "transit", name: "\u8F68\u9053\u4EA4\u901A", icon: "\u{1F686}", fn: () => game2.openBuildPanel("transit", "rail_track") },
          { id: "services", name: "\u516C\u5171\u670D\u52A1", icon: "\u{1F692}", fn: () => game2.openBuildPanel("services") },
          { id: "leisure", name: "\u516C\u56ED\u6587\u5A31", icon: "\u{1F338}", fn: () => game2.openBuildPanel("leisure") },
          { id: "landmarks", name: "\u57CE\u5E02\u5730\u6807", icon: "\u{1F3DF}", fn: () => game2.openBuildPanel("landmarks") },
          { id: "expand", name: "\u6269\u5EFA\u9886\u571F", icon: "\u{1F5FA}", fn: () => game2.openExpandMode() },
          { id: "bulldoze", name: "\u62C6\u9664\u6A21\u5F0F", icon: "\u{1F69C}", fn: () => game2.openBuildPanel("bulldoze") }
        ];
        more.forEach((it, idx) => {
          const col = idx % 3;
          const row = Math.floor(idx / 3);
          const cx = px + 62 + col * 116;
          const cy = py + 194 + row * 72;
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(cx, cy, 22, 0, Math.PI * 2);
          ctx.fill();
          if (it.id === "expand" || it.id === "transit") {
            ctx.strokeStyle = it.id === "transit" ? "#0EA5E9" : "#10B981";
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          ctx.textAlign = "center";
          ctx.font = `700 20px ${FONT}`;
          ctx.fillText(it.icon, cx, cy + 1);
          ctx.fillStyle = "#1E293B";
          ctx.font = `700 10.5px ${FONT}`;
          ctx.fillText(it.name, cx, cy + 33);
          this._addBtn(cx - 32, cy - 24, 64, 68, `\u5206\u7C7B:${it.name}`, it.fn);
        });
      }
      ctx.restore();
    }
    // ============ 6. 蓝图模式底部天蓝托盘（支持道路/林荫道/公交站及 5+ 项多页滑动翻页，1:1 复刻视频 00:17 / 00:50 / 01:03） ============
    _drawMiniRoadIcon(ctx, cx, cy, isAvenue) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy + 2);
      ctx.lineTo(cx, cy - 11);
      ctx.lineTo(cx + 24, cy + 2);
      ctx.lineTo(cx, cy + 15);
      ctx.closePath();
      ctx.fillStyle = isAvenue ? "#16A34A" : "#64748B";
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 19, cy + 2);
      ctx.lineTo(cx, cy - 8);
      ctx.lineTo(cx + 19, cy + 2);
      ctx.lineTo(cx, cy + 12);
      ctx.closePath();
      ctx.fillStyle = "#334155";
      ctx.fill();
      if (isAvenue) {
        ctx.strokeStyle = "#34D399";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy + 6.5);
        ctx.lineTo(cx + 10, cy - 3.5);
        ctx.stroke();
        for (const [tx, ty] of [[-5, 2], [4, -3], [0, -1]]) {
          ctx.fillStyle = "#15803D";
          ctx.beginPath();
          ctx.arc(cx + tx, cy + ty - 4, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#4ADE80";
          ctx.beginPath();
          ctx.arc(cx + tx - 1, cy + ty - 5.2, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = "#F8FAFC";
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(cx - 11, cy + 7);
        ctx.lineTo(cx + 11, cy - 4);
        ctx.stroke();
      }
      ctx.restore();
    }
    _renderBlueprintTray(ctx, game2, H) {
      const panel = game2.buildPanel;
      const listIds = PANEL_FACILITIES[panel] || [];
      const eng = game2.engine;
      const trayH = 84;
      const trayY = H - trayH - 58;
      const usePager = listIds.length > 4;
      if ((panel === "road" || panel === "transit") && !game2.pendingRoad && !game2.pendingPlacement) {
        const barX = 106;
        const barW = LOGICAL_W - barX - 10;
        const barY = trayY - 34;
        roundRect(ctx, barX, barY, barW, 28, 12);
        ctx.fillStyle = "rgba(15, 29, 52, 0.9)";
        ctx.fill();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.42)";
        ctx.lineWidth = 1;
        ctx.stroke();
        const sAct = game2.networkToolMode === "straight";
        roundRect(ctx, barX + 5, barY + 3, 60, 22, 8);
        ctx.fillStyle = sAct ? "#0EA5E9" : "#334155";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 10px ${FONT}`;
        ctx.fillText("\u2501 \u76F4\u7EBF", barX + 35, barY + 14.5);
        this._addBtn(barX + 5, barY + 3, 60, 22, "\u5DE5\u5177:\u76F4\u7EBF", () => game2.setNetworkToolMode("straight"));
        roundRect(ctx, barX + 69, barY + 3, 60, 22, 8);
        ctx.fillStyle = !sAct ? "#0EA5E9" : "#334155";
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText("\u256D \u66F2\u7EBF", barX + 99, barY + 14.5);
        this._addBtn(barX + 69, barY + 3, 60, 22, "\u5DE5\u5177:\u66F2\u7EBF", () => game2.setNetworkToolMode("curve"));
        const elev = game2.networkElevation || 0;
        const eTxt = elev > 0 ? `+${elev}m\u9AD8\u67B6` : elev < 0 ? `${elev}m\u5730\u4E0B` : "0m\u5730\u9762";
        roundRect(ctx, barX + 136, barY + 3, 28, 22, 7);
        ctx.fillStyle = elev > -10 ? "#334155" : "rgba(51, 65, 85, 0.45)";
        ctx.fill();
        ctx.fillStyle = elev > -10 ? "#FFFFFF" : "#94A3B8";
        ctx.font = `900 12px ${FONT}`;
        ctx.fillText("\u2193", barX + 150, barY + 14.5);
        this._addBtn(barX + 136, barY + 3, 28, 22, "\u6807\u9AD8\u964D\u4F4E", () => game2.adjustElevation(-1), elev <= -10);
        ctx.fillStyle = "#7DD3FC";
        ctx.font = `800 10px ${FONT}`;
        ctx.fillText(eTxt, barX + 196, barY + 14.5);
        roundRect(ctx, barX + 228, barY + 3, 28, 22, 7);
        ctx.fillStyle = elev < 10 ? "#334155" : "rgba(51, 65, 85, 0.45)";
        ctx.fill();
        ctx.fillStyle = elev < 10 ? "#FFFFFF" : "#94A3B8";
        ctx.font = `900 12px ${FONT}`;
        ctx.fillText("\u2191", barX + 242, barY + 14.5);
        this._addBtn(barX + 228, barY + 3, 28, 22, "\u6807\u9AD8\u5347\u9AD8", () => game2.adjustElevation(1), elev >= 10);
        if (usePager) {
          const visibleCount2 = 3;
          const maxOffset2 = Math.max(0, listIds.length - visibleCount2);
          const offset2 = Math.max(0, Math.min(maxOffset2, game2.trayOffset || 0));
          ctx.textAlign = "right";
          ctx.fillStyle = "#E0F2FE";
          ctx.font = `800 10px ${FONT}`;
          ctx.fillText(`${offset2 + 1}-${Math.min(listIds.length, offset2 + visibleCount2)} / ${listIds.length}`, barX + barW - 10, barY + 14.5);
        } else {
          ctx.textAlign = "right";
          ctx.fillStyle = "#CBD5E1";
          ctx.font = `700 9.5px ${FONT}`;
          ctx.fillText("\u53EF\u8DE8\u6CB3\u67B6\u6865", barX + barW - 10, barY + 14.5);
        }
      }
      const tg = ctx.createLinearGradient(0, trayY, 0, trayY + trayH);
      tg.addColorStop(0, "rgba(176, 224, 250, 0.94)");
      tg.addColorStop(1, "rgba(128, 198, 240, 0.97)");
      ctx.fillStyle = tg;
      ctx.fillRect(0, trayY, LOGICAL_W, trayH);
      ctx.fillStyle = "rgba(255,255,255,0.78)";
      ctx.fillRect(0, trayY, LOGICAL_W, 2);
      const advKey = panel === "zones" || panel === "road" ? "adv_foreman" : panel === "power" ? "adv_power" : panel === "water" ? "adv_water" : "adv_secretary";
      const advSp = this.assets ? this.assets.getSprite(advKey) : null;
      if (advSp) {
        const aw = 96;
        const ah = aw * (advSp.h / advSp.w);
        ctx.drawImage(advSp.img, advSp.x, advSp.y, advSp.w, advSp.h, 6, trayY + trayH - ah + 2, aw, ah);
      }
      const visibleCount = usePager ? 3 : listIds.length;
      const maxOffset = usePager ? Math.max(0, listIds.length - visibleCount) : 0;
      const offset = usePager ? Math.max(0, Math.min(maxOffset, game2.trayOffset || 0)) : 0;
      const shownIds = usePager ? listIds.slice(offset, offset + visibleCount) : listIds;
      if (usePager) {
        if (panel !== "road" && panel !== "transit") {
          const pTxt = `${offset + 1}-${offset + shownIds.length} / ${listIds.length}`;
          roundRect(ctx, LOGICAL_W - 64, trayY - 22, 54, 18, 9);
          ctx.fillStyle = "rgba(15, 29, 52, 0.8)";
          ctx.fill();
          ctx.textAlign = "center";
          ctx.fillStyle = "#E0F2FE";
          ctx.font = `800 9.5px ${FONT}`;
          ctx.fillText(pTxt, LOGICAL_W - 37, trayY - 12.5);
        }
        const drawArrow = (ax, sym, canClick, label, delta) => {
          roundRect(ctx, ax, trayY + 20, 22, 44, 10);
          ctx.fillStyle = canClick ? "rgba(255, 255, 255, 0.94)" : "rgba(255, 255, 255, 0.34)";
          ctx.fill();
          ctx.strokeStyle = canClick ? "#0284C7" : "rgba(255,255,255,0.45)";
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = canClick ? "#0369A1" : "#94A3B8";
          ctx.font = `900 16px ${FONT}`;
          ctx.fillText(sym, ax + 11, trayY + 42.5);
          this._addBtn(ax, trayY + 14, 24, 56, label, () => game2.scrollTray(delta), !canClick);
        };
        drawArrow(106, "\u2039", offset > 0, "\u6258\u76D8\u5DE6\u7FFB", -2);
        drawArrow(LOGICAL_W - 28, "\u203A", offset < maxOffset, "\u6258\u76D8\u53F3\u7FFB", 2);
      }
      const startX = usePager ? 133 : 110;
      const endPad = usePager ? 34 : 10;
      const availW = LOGICAL_W - startX - endPad;
      const gap = shownIds.length >= 4 ? 6 : 8;
      const cardW = Math.min(108, Math.floor((availW - gap * Math.max(0, shownIds.length - 1)) / Math.max(1, shownIds.length)));
      shownIds.forEach((facId, idx) => {
        const fac = FACILITY_MAP[facId];
        if (!fac) return;
        const x = startX + idx * (cardW + gap);
        const locked = fac.tier > eng.mayorTier;
        const selected = game2.selectedFacility === facId;
        roundRect(ctx, x, trayY + 6, cardW, trayH - 12, 12);
        ctx.fillStyle = selected ? "rgba(255, 255, 255, 0.96)" : "rgba(255, 255, 255, 0.62)";
        ctx.fill();
        ctx.strokeStyle = selected ? "#0284C7" : "rgba(255,255,255,0.85)";
        ctx.lineWidth = selected ? 2.4 : 1.2;
        ctx.stroke();
        this._drawFacilityCardThumb(ctx, facId, x + cardW / 2, trayY + 31, cardW - 12, 42, locked);
        ctx.textAlign = "center";
        ctx.fillStyle = locked ? "#64748B" : "#0F172A";
        ctx.font = `800 10.2px ${FONT}`;
        ctx.fillText(
          locked ? `\u{1F512}Lv.${fac.tier} ${fac.short}` : `${fac.short} $${fac.cost}`,
          x + cardW / 2,
          trayY + trayH - 14,
          cardW - 6
        );
        this._uiRects[`fac:${facId}`] = { x, y: trayY + 6, w: cardW, h: trayH - 12 };
        this._addBtn(
          x,
          trayY + 6,
          cardW,
          trayH - 12,
          `\u8BBE\u65BD:${fac.short}`,
          () => game2.selectFacility(facId),
          false,
          !locked && !fac.isRoad && !fac.isTrack ? { dragFacilityId: facId } : null
        );
      });
      this._drawBottomCloseCircle(ctx, H - 30, () => game2.closeBuildPanel());
    }
    _renderModeCloseBar(ctx, game2, H) {
      const tip = "\u{1F69C} \u62C6\u9664\u6A21\u5F0F\uFF1A\u8F7B\u70B9\u5DF2\u6709\u5EFA\u7B51\u62C6\u9664\u5E76\u8FD4\u8FD8 50% \u7ECF\u8D39";
      roundRect(ctx, 24, H - 96, LOGICAL_W - 48, 30, 15);
      ctx.fillStyle = "rgba(127, 29, 29, 0.88)";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `700 11.5px ${FONT}`;
      ctx.fillText(tip, LOGICAL_W / 2, H - 81);
      this._drawBottomCloseCircle(ctx, H - 34, () => game2.closeBuildPanel());
    }
    // ============ 6.5 领土扩建规划视图（顶部版图进度条 + 底部可扩建新区托盘 / 选中新区批复卡） ============
    _renderLandExpansionUI(ctx, game2, H) {
      const eng = game2.engine;
      const st = eng.stats;
      const bw = 312;
      const bx = (LOGICAL_W - bw) / 2;
      const by = 104;
      ctx.save();
      roundRect(ctx, bx, by, bw, 32, 16);
      ctx.fillStyle = "rgba(6, 78, 59, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "#34D399";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#ECFDF5";
      ctx.font = `800 11.5px ${FONT}`;
      ctx.fillText(
        `\u{1F5FA} \u57CE\u5E02\u9886\u571F\u89C4\u5212 \xB7 \u5DF2\u89E3\u9501 ${st.unlockedSectors}/${st.totalSectors} \u533A (${st.unlockedTiles} \u683C)`,
        LOGICAL_W / 2,
        by + 16.5
      );
      ctx.restore();
      if (game2.selectedExpansion) {
        this._renderExpansionConfirmCard(ctx, game2, H);
        return;
      }
      const adjacent = eng.getExpandableSectors({ adjacentOnly: true }).slice(0, 4);
      const trayH = 86;
      const trayY = H - trayH - 58;
      const tg = ctx.createLinearGradient(0, trayY, 0, trayY + trayH);
      tg.addColorStop(0, "rgba(209, 250, 229, 0.95)");
      tg.addColorStop(1, "rgba(167, 243, 208, 0.96)");
      ctx.fillStyle = tg;
      ctx.fillRect(0, trayY, LOGICAL_W, trayH);
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.fillRect(0, trayY, LOGICAL_W, 2);
      if (!adjacent.length) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#065F46";
        ctx.font = `800 14px ${FONT}`;
        ctx.fillText("\u{1F3C6} \u606D\u559C\u5E02\u957F\uFF01\u5168\u57CE 48\xD748\uFF0836 \u4E2A\u884C\u653F\u533A\uFF09\u5DF2\u5168\u90E8\u89E3\u9501\uFF01", LOGICAL_W / 2, trayY + trayH / 2);
      } else {
        const pad = 12;
        const gap = 8;
        const cw = Math.floor((LOGICAL_W - pad * 2 - gap * (adjacent.length - 1)) / adjacent.length);
        adjacent.forEach((item, idx) => {
          const sec = item.def;
          const x = pad + idx * (cw + gap);
          roundRect(ctx, x, trayY + 8, cw, trayH - 16, 12);
          ctx.fillStyle = item.ok ? "rgba(255, 255, 255, 0.94)" : "rgba(241, 245, 249, 0.8)";
          ctx.fill();
          ctx.strokeStyle = item.ok ? "#10B981" : "#94A3B8";
          ctx.lineWidth = item.ok ? 2 : 1.2;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.font = `700 20px ${FONT}`;
          ctx.fillText(sec.badge, x + cw / 2, trayY + 26);
          ctx.fillStyle = "#0F172A";
          ctx.font = `800 10.5px ${FONT}`;
          ctx.fillText(sec.name, x + cw / 2, trayY + 47, cw - 8);
          ctx.fillStyle = item.ok ? "#059669" : "#64748B";
          ctx.font = `800 10px ${FONT}`;
          ctx.fillText(
            item.ok ? `\u{1F513} $${sec.cost}` : eng.mayorTier < sec.reqTier ? `\u{1F512} Lv.${sec.reqTier}` : `\u{1F512} $${sec.cost}`,
            x + cw / 2,
            trayY + 64,
            cw - 8
          );
          this._addBtn(
            x,
            trayY + 8,
            cw,
            trayH - 16,
            `\u6258\u76D8\u6269\u5730:${sec.id}`,
            () => game2.selectExpansionSector(sec.sx, sec.sy, { focus: true })
          );
        });
      }
      this._drawBottomCloseCircle(ctx, H - 30, () => game2.closeBuildPanel());
    }
    _renderExpansionConfirmCard(ctx, game2, H) {
      const eng = game2.engine;
      const sel = game2.selectedExpansion;
      if (!sel) return;
      const info = eng.canExpandSector(sel.sx, sel.sy);
      if (!info || !info.def || info.alreadyUnlocked) return;
      const sec = info.def;
      const ts = info.terrainSummary || { grass: 64, sand: 0, hill: 0, water: 0, buildable: 64, waterfront: 0 };
      const cardW = this.isLandscape ? Math.min(460, this.W - 28) : this.W - 24;
      const cardH = 156;
      const cx = this.isLandscape ? Math.floor((this.W - cardW) / 2) : 12;
      const cy = this.isLandscape ? H - cardH - 72 : H - cardH - 16;
      ctx.save();
      ctx.fillStyle = "rgba(2, 6, 23, 0.45)";
      roundRect(ctx, cx, cy + 5, cardW, cardH, 18);
      ctx.fill();
      const bgG = ctx.createLinearGradient(cx, cy, cx + cardW, cy + cardH);
      bgG.addColorStop(0, info.ok ? "#064E3B" : "#1E293B");
      bgG.addColorStop(0.55, "rgba(15, 23, 42, 0.96)");
      bgG.addColorStop(1, "rgba(15, 23, 42, 0.98)");
      roundRect(ctx, cx, cy, cardW, cardH, 18);
      ctx.fillStyle = bgG;
      ctx.fill();
      ctx.strokeStyle = info.ok ? "#34D399" : "#FBBF24";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      roundRect(ctx, cx + 12, cy + 14, 66, 74, 12);
      ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      ctx.fill();
      ctx.strokeStyle = info.ok ? "rgba(52, 211, 153, 0.5)" : "rgba(251, 191, 36, 0.4)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `700 28px ${FONT}`;
      ctx.fillText(sec.badge, cx + 45, cy + 40);
      ctx.fillStyle = "#A7F3D0";
      ctx.font = `800 9.5px ${FONT}`;
      ctx.fillText("8\xD78 +64\u683C", cx + 45, cy + 72, 56);
      this._drawCloseBtn(ctx, cx + cardW - 38, cy + 10, () => {
        game2.cancelLandExpansion();
      });
      const tx = cx + 90;
      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 15px ${FONT}`;
      ctx.fillText(`\u{1F5FA} \u6269\u5EFA\uFF1A${sec.name}`, tx, cy + 24);
      const ringLabel = sec.ring === 1 ? "\u5185\u73AF\u65B0\u533A" : "\u5916\u73AF\u5927\u90FD\u4F1A";
      const badgeTxt = info.ok ? `\u2713 ${ringLabel}` : `\u{1F512} ${info.reason}`;
      ctx.font = `700 10px ${FONT}`;
      const bW = Math.min(cardW - 140, ctx.measureText(badgeTxt).width + 14);
      roundRect(ctx, tx, cy + 36, bW, 18, 9);
      ctx.fillStyle = info.ok ? "rgba(16, 185, 129, 0.25)" : "rgba(245, 158, 11, 0.25)";
      ctx.fill();
      ctx.strokeStyle = info.ok ? "#34D399" : "#FBBF24";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = info.ok ? "#A7F3D0" : "#FDE68A";
      ctx.fillText(badgeTxt, tx + 7, cy + 45.5, bW - 10);
      const terrainParts = [`\u53EF\u5EFA ${ts.buildable} \u683C`];
      if (ts.sand > 0) terrainParts.push(`\u6C99\u6EE9 ${ts.sand}`);
      if (ts.hill > 0) terrainParts.push(`\u6797\u5761 ${ts.hill}`);
      if (ts.water > 0) terrainParts.push(`\u6C34\u57DF ${ts.water}`);
      if (ts.waterfront > 0) terrainParts.push(`\u{1F30A} \u6EE8\u6C34\u6EA2\u4EF7\u4F4D ${ts.waterfront}`);
      ctx.fillStyle = "#7DD3FC";
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(terrainParts.join(" \xB7 "), tx, cy + 68, cardW - 104);
      ctx.fillStyle = "#CBD5E1";
      ctx.font = `500 10.5px ${FONT}`;
      ctx.fillText(sec.desc, tx, cy + 87, cardW - 104);
      const btnY = cy + cardH - 46;
      const okW = cardW - 126;
      roundRect(ctx, cx + 12, btnY, okW, 36, 11);
      ctx.fillStyle = info.ok ? "#10B981" : "#334155";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = info.ok ? "#FFFFFF" : "#94A3B8";
      ctx.font = `800 13px ${FONT}`;
      ctx.fillText(
        info.ok ? `\u2713 \u6279\u51C6\u6269\u5EFA\u9886\u571F (-$${sec.cost.toLocaleString()})` : `${info.reason}\uFF08\u9700 $${sec.cost.toLocaleString()}\uFF09`,
        cx + 12 + okW / 2,
        btnY + 18.5,
        okW - 12
      );
      this._addBtn(cx + 12, btnY, okW, 36, "\u786E\u8BA4\u6269\u5730", () => game2.confirmLandExpansion(), !info.ok);
      const cancelX = cx + 20 + okW;
      const cancelW = cardW - okW - 32;
      roundRect(ctx, cancelX, btnY, cancelW, 36, 11);
      ctx.fillStyle = "#334155";
      ctx.fill();
      ctx.fillStyle = "#E2E8F0";
      ctx.font = `700 12.5px ${FONT}`;
      ctx.fillText(game2.buildPanel === "expand" ? "\u6362\u5730\u5757" : "\u53D6\u6D88", cancelX + cancelW / 2, btnY + 18.5);
      this._addBtn(cancelX, btnY, cancelW, 36, "\u53D6\u6D88\u6269\u5730", () => game2.cancelLandExpansion());
      ctx.restore();
    }
    _drawBottomCloseCircle(ctx, cy, onClick) {
      const cx = LOGICAL_W / 2;
      const r = 22;
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
      ctx.beginPath();
      ctx.arc(cx, cy + 3, r, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
      g.addColorStop(0, "#38BDF8");
      g.addColorStop(1, "#0284C7");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 19px ${FONT}`;
      ctx.fillText("\u2715", cx, cy + 1);
      ctx.restore();
      this._addBtn(cx - r, cy - r, r * 2, r * 2, "\u5173\u95ED\u9762\u677F", onClick);
    }
    // ============ 7. 9 大领域定制化特化建筑检视工作室面板（专属建筑风格主题 + 实时指标 + 特色交互 + 城规知识卡！） ============
    _renderFloatingInspector(ctx, game2, H) {
      var _a, _b, _c, _d;
      const eng = game2.engine;
      const sel = game2.selectedTile;
      const info = sel ? eng.getBuildingInspectorData(sel.x, sel.y) : null;
      if (!info) return;
      const { tile, b, def, style, archName, services, synergyBadges, quote, specialAction, upgradeInfo, waterfrontBonus } = info;
      const role = style.uxRole || "service";
      const cardW = this.isLandscape ? Math.min(456, this.W - 28) : this.W - 24;
      const cardH = 162;
      const cx = 12;
      const cy = this.isLandscape ? H - cardH - 72 : H - cardH - 16;
      ctx.save();
      ctx.fillStyle = "rgba(2, 6, 23, 0.42)";
      roundRect(ctx, cx, cy + 5, cardW, cardH, 18);
      ctx.fill();
      const bgG = ctx.createLinearGradient(cx, cy, cx + cardW, cy + cardH);
      bgG.addColorStop(0, style.soft || "#0F172A");
      bgG.addColorStop(0.55, "rgba(15, 23, 42, 0.96)");
      bgG.addColorStop(1, "rgba(15, 23, 42, 0.98)");
      roundRect(ctx, cx, cy, cardW, cardH, 18);
      ctx.fillStyle = bgG;
      ctx.fill();
      ctx.strokeStyle = style.theme || "#38BDF8";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      roundRect(ctx, cx + 16, cy + 1, cardW - 32, 3.5, 2);
      ctx.fillStyle = style.theme || "#38BDF8";
      ctx.fill();
      roundRect(ctx, cx + 10, cy + 14, 70, 72, 12);
      const thumbG = ctx.createLinearGradient(cx + 10, cy + 14, cx + 10, cy + 86);
      thumbG.addColorStop(0, "rgba(30, 58, 95, 0.55)");
      thumbG.addColorStop(1, "rgba(15, 23, 42, 0.72)");
      ctx.fillStyle = thumbG;
      ctx.fill();
      ctx.strokeStyle = `${style.theme || "#38BDF8"}77`;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      const spKey = resolveBuildingSpriteKey(b);
      const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
      if (sp) {
        const sc = Math.min(58 / sp.w, 60 / sp.h);
        ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, cx + 10 + (70 - sp.w * sc) / 2, cy + 14 + (72 - sp.h * sc) / 2, sp.w * sc, sp.h * sc);
      } else if (["road", "avenue", "highway", "rail_track", "metro_track", "rail_hub", "metro_station"].includes(b.id)) {
        this._drawFacilityCardThumb(ctx, b.id, cx + 45, cy + 50, 56, 56, false);
      } else {
        ctx.textAlign = "center";
        ctx.font = `700 28px ${FONT}`;
        ctx.fillText(style.badge || "\u{1F3DB}", cx + 45, cy + 50);
      }
      this._drawCloseBtn(ctx, cx + cardW - 38, cy + 10, () => {
        game2.selectedTile = null;
        game2.sound.playClick();
      });
      const tx = cx + 90;
      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 14.5px ${FONT}`;
      const titleStr = `${def.name}${def.zone || b.id === "city_hall" ? ` Lv.${b.level}` : ""}`;
      ctx.fillText(titleStr, tx, cy + 23);
      const archX = tx + Math.min(118, ctx.measureText(titleStr).width + 8);
      ctx.font = `700 10px ${FONT}`;
      const archW = Math.min(cx + cardW - 44 - archX, ctx.measureText(`${style.badge} ${archName}`).width + 12);
      if (archW > 46) {
        roundRect(ctx, archX, cy + 14, archW, 18, 9);
        ctx.fillStyle = `${style.theme || "#38BDF8"}33`;
        ctx.fill();
        ctx.strokeStyle = `${style.theme || "#38BDF8"}88`;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#F8FAFC";
        ctx.fillText(`${style.badge} ${archName}`, archX + 6, cy + 23.5, archW - 10);
      }
      const midY = cy + 44;
      if (role === "residential") {
        ctx.fillStyle = "#A7F3D0";
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(
          `\u{1F465} ${Math.round(b.pop)}/${def.popCap[b.level - 1]}  \xB7  \u{1F48E}\u5730\u4EF7 ${b.landValue}  \xB7  \u{1F60A}${b.happiness}%  \xB7  ${b.powered ? "\u26A1" : "\u274C\u26A1"} ${b.watered ? "\u{1F4A7}" : "\u274C\u{1F4A7}"}`,
          tx,
          midY
        );
        const checks = [
          { k: "fire", icon: "\u{1F692}\u6D88", on: services.fire },
          { k: "police", icon: "\u{1F693}\u8B66", on: services.police },
          { k: "health", icon: "\u{1F3E5}\u533B", on: services.health },
          { k: "edu", icon: "\u{1F4DA}\u5B66", on: services.edu },
          { k: "park", icon: "\u{1F333}\u56ED", on: services.park },
          { k: "transit", icon: "\u{1F68C}\u4EA4", on: services.transit }
        ];
        checks.forEach((ck, i) => {
          const px = tx + i * 56;
          roundRect(ctx, px, midY + 12, 52, 18, 6);
          ctx.fillStyle = ck.on ? "rgba(16, 185, 129, 0.28)" : "rgba(51, 65, 85, 0.45)";
          ctx.fill();
          ctx.strokeStyle = ck.on ? "#34D399" : "rgba(148, 163, 184, 0.22)";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.save();
          if (!ck.on) ctx.globalAlpha = 0.42;
          ctx.textAlign = "center";
          ctx.fillStyle = ck.on ? "#ECFDF5" : "#94A3B8";
          ctx.font = `700 9.5px ${FONT}`;
          ctx.fillText(ck.icon, px + 26, midY + 21.5);
          ctx.restore();
        });
        ctx.textAlign = "left";
      } else if (role === "commercial") {
        ctx.fillStyle = "#93C5FD";
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(`\u{1F4BC} \u5C97\u4F4D ${Math.round(b.jobs)}/${def.jobsCap[b.level - 1]}  \xB7  \u{1F48E}\u5730\u4EF7 ${b.landValue}  \xB7  \u263A${b.happiness}%`, tx, midY);
        const badges = [
          { txt: services.transit ? "\u{1F68C} TOD\u5BA2\u6D41 +22%" : "\u{1F68C} \u65E0\u516C\u4EA4\u7AD9", on: services.transit },
          { txt: services.edu ? "\u{1F393} \u5B66\u533A\u6D88\u8D39 +14%" : "\u{1F393} \u65E0\u5B66\u533A\u8986\u76D6", on: services.edu },
          { txt: b.roadConnected ? "\u{1F6E3} \u4E3B\u5E72\u8FDE\u901A +8%" : "\u26A0 \u65AD\u5934\u8DEF\u6BB5", on: b.roadConnected }
        ];
        badges.forEach((bg, i) => {
          const px = tx + i * 112;
          roundRect(ctx, px, midY + 12, 106, 18, 6);
          ctx.fillStyle = bg.on ? "rgba(59, 130, 246, 0.28)" : "rgba(51, 65, 85, 0.55)";
          ctx.fill();
          ctx.textAlign = "center";
          ctx.fillStyle = bg.on ? "#DBEAFE" : "#94A3B8";
          ctx.font = `700 9.5px ${FONT}`;
          ctx.fillText(bg.txt, px + 53, midY + 21.5, 100);
        });
        ctx.textAlign = "left";
      } else if (role === "industrial") {
        ctx.fillStyle = b.cleanTech ? "#6EE7B7" : "#FDE68A";
        ctx.font = `700 10.5px ${FONT}`;
        const modeTxt = b.cleanTech ? "\u{1F52C} \u96F6\u78B3\u79D1\u521B\u8C37 (+28%\u7A0E)" : b.ecoFilter ? "\u{1F33F} \u73AF\u4FDD\u6EE4\u7F51 (-40%\u6C61)" : "\u{1F3ED} \u4F20\u7EDF\u5236\u9020\u57FA\u5730";
        ctx.fillText(`\u{1F477} ${Math.round(b.jobs)}/${def.jobsCap[b.level - 1]}  \xB7  \u{1F4A8} \u6C61\u67D3 ${b.pollution}  \xB7  ${modeTxt}`, tx, midY, cardW - 104);
        const synTxt = synergyBadges.length ? synergyBadges.join("  ") : "\u63D0\u793A\uFF1A\u5EFA\u7406\u5DE5\u5B66\u9662\u53EF\u81EA\u52A8\u8F6C\u578B\u96F6\u78B3\u79D1\u521B\uFF0C\u6216\u5B89\u88C5\u73AF\u4FDD\u6EE4\u7F51";
        ctx.fillStyle = "#CBD5E1";
        ctx.font = `600 10px ${FONT}`;
        ctx.fillText(synTxt, tx, midY + 21, cardW - 104);
      } else if (role === "power" || role === "water") {
        const isPow = role === "power";
        const sup = isPow ? eng.stats.powerSupply : eng.stats.waterSupply;
        const dem = isPow ? eng.stats.powerDemand : eng.stats.waterDemand;
        const gen = isPow ? def.powerGen : def.waterGen + (waterfrontBonus ? def.waterfrontBonusGen || 0 : 0);
        const loadPct = sup > 0 ? Math.min(100, Math.round(dem / sup * 100)) : 100;
        ctx.fillStyle = isPow ? "#FDE047" : "#7DD3FC";
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(
          isPow ? `\u26A1 \u672C\u7AD9 +${gen} MW \xB7 \u5168\u57CE\u8D1F\u8F7D ${dem}/${sup} (${loadPct}%) \xB7 \u6E05\u6D01\u5360\u6BD4 ${Math.round((eng.stats.cleanEnergyRatio || 0) * 100)}%` : `\u{1F4A7} \u672C\u7AD9 +${gen} kL${waterfrontBonus ? `(\u542B\u4E34\u6C34+${def.waterfrontBonusGen || 45})` : ""} \xB7 \u5168\u57CE\u4F9B\u9700 ${dem}/${sup} (${loadPct}%)`,
          tx,
          midY,
          cardW - 104
        );
        const bw2 = cardW - 112;
        roundRect(ctx, tx, midY + 13, bw2, 13, 6);
        ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
        ctx.fill();
        roundRect(ctx, tx, midY + 13, Math.max(12, Math.round(bw2 * (loadPct / 100))), 13, 6);
        ctx.fillStyle = loadPct > 92 ? "#EF4444" : isPow ? "#FACC15" : "#0EA5E9";
        ctx.fill();
      } else if (role === "service") {
        ctx.fillStyle = "#E2E8F0";
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(
          `${style.badge} \u8986\u76D6\u534A\u5F84 ${def.radius} \u683C \xB7 \u5DF2\u5B88\u62A4 ${b.coveredBuildings || 0} \u5904\u5206\u533A \xB7 \u60E0\u53CA ${b.coveredPop || 0} \u4EBA`,
          tx,
          midY,
          cardW - 104
        );
        ctx.fillStyle = "#93C5FD";
        ctx.font = `600 10px ${FONT}`;
        const svcExtra = def.isUniversity ? `\u{1F393} \u5168\u57CE\u5DF2\u8F6C\u5316 ${((_a = eng.stats.synergyCounts) == null ? void 0 : _a.innovation) || 0} \u5EA7\u751F\u6001\u79D1\u521B\u56ED \xB7 \u6559\u80B2\u8986\u76D6 ${eng.stats.eduCoveragePct || 0}%` : `\u7EF4\u62A4 -$${def.upkeep}/\u65E5 \xB7 \u5E78\u798F +${def.happyBonus || 0} \xB7 \u5168\u57CE\u57FA\u7840\u670D\u52A1\u8986\u76D6 ${eng.stats.serviceCoveragePct || 0}%`;
        ctx.fillText(svcExtra, tx, midY + 21, cardW - 104);
      } else if (role === "leisure") {
        ctx.fillStyle = "#86EFAC";
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(
          `\u{1F338} \u5F71\u54CD ${def.radius} \u683C \xB7 \u60E0\u53CA ${b.coveredBuildings || 0} \u5904\u5EFA\u7B51${def.scrub ? ` \xB7 \u5438\u6C61 -${def.scrub}` : ""}${def.tourism ? ` \xB7 \u6587\u65C5 +$${def.tourism}/\u65E5` : ""}`,
          tx,
          midY,
          cardW - 104
        );
        ctx.fillStyle = "#CBD5E1";
        ctx.font = `600 10px ${FONT}`;
        ctx.fillText(synergyBadges.length ? `\u5DF2\u6FC0\u6D3B\u534F\u540C\uFF1A${synergyBadges.join(" \xB7 ")}` : def.desc, tx, midY + 21, cardW - 104);
      } else if (role === "transit") {
        ctx.fillStyle = "#7DD3FC";
        ctx.font = `700 10.5px ${FONT}`;
        if (def.isTrack) {
          const isMetro = def.trackType === "metro";
          const elev = b.elevation || 0;
          const elevLbl = elev > 0 ? `+${elev}m \u9AD8\u67B6\u7EBF` : elev < 0 ? `${elev}m \u5730\u4E0B\u96A7\u9053` : "0m \u5730\u9762\u53CC\u7EBF";
          const netTiles = isMetro ? eng.stats.metroTiles || 0 : eng.stats.railTiles || 0;
          const activeTrains = isMetro ? (eng.metros || []).length : (eng.trains || []).length;
          ctx.fillText(
            `\u{1F686} ${elevLbl}${b.isBridge ? " \xB7 \u8DE8\u6CB3\u94A2\u62F1\u6865" : ""} \xB7 \u5168\u7F51 ${netTiles} \u683C \xB7 \u5728\u7EBF\u5217\u8F66 ${activeTrains} \u5217`,
            tx,
            midY,
            cardW - 104
          );
          ctx.fillStyle = "#CBD5E1";
          ctx.font = `600 10px ${FONT}`;
          ctx.fillText(
            activeTrains > 0 ? `\u2728 \u5730\u94C1/\u57CE\u9645\u5217\u8F66\u6B63\u5728\u672C\u7EBF\u81EA\u52A8\u8FD0\u884C \xB7 \u53EF\u70B9\u51FB\u4E0B\u65B9\u6309\u94AE\u4E00\u952E\u5207\u6362\u6807\u9AD8` : `\u{1F4A1} \u518D\u5EF6\u4F38 1 \u683C\u8FDE\u901A\u8F68\u9053\u6216\u8854\u63A5\u8F66\u7AD9\u5373\u53EF\u81EA\u52A8\u53D1\u8F66\uFF01`,
            tx,
            midY + 21,
            cardW - 104
          );
        } else if (def.isTransitStation) {
          ctx.fillText(
            `\u{1F689} TOD \u8F90\u5C04 ${def.radius} \u683C \xB7 \u670D\u52A1 ${b.coveredBuildings || 0} \u5904\u5EFA\u7B51 (${b.coveredPop || 0}\u4EBA) \xB7 \u5BA2\u6D41 ${eng.stats.transitRidership || 0}`,
            tx,
            midY,
            cardW - 104
          );
          ctx.fillStyle = "#CBD5E1";
          ctx.font = `600 10px ${FONT}`;
          ctx.fillText(
            `\u{1F686} \u5728\u7EBF\u5217\u8F66 ${(eng.trains || []).length + (eng.metros || []).length} \u5217 \xB7 \u63A5\u9A73\u53CC\u5411\u94C1\u8DEF\u6216\u8F7B\u8F68\u7EBF\u5373\u53EF\u8054\u52A8\u53D1\u8F66 \xB7 \u6587\u65C5 +$${def.tourism || 0}/\u65E5`,
            tx,
            midY + 21,
            cardW - 104
          );
        } else if (b.id === "highway") {
          const ov = tile.trackOverlay;
          const ovDef = ov ? FACILITY_MAP[ov.id] : null;
          const crossTxt = ov ? (ov.elevation || 0) === 0 && (b.elevation || 0) === 0 ? ` \xB7 \u{1F6A7}${(ovDef == null ? void 0 : ovDef.short) || "\u94C1\u8DEF"}\u5E73\u4EA4\u9053\u53E3` : (ov.elevation || 0) > 0 ? ` \xB7 \u{1F309}${(ovDef == null ? void 0 : ovDef.short) || "\u8F68\u4EA4"}+${ov.elevation}m\u4E0A\u8DE8` : (ov.elevation || 0) < 0 ? ` \xB7 \u{1F687}${(ovDef == null ? void 0 : ovDef.short) || "\u8F68\u4EA4"}${ov.elevation}m\u96A7\u9053` : ` \xB7 \u{1F309}\u4E0A\u8DE8${(ovDef == null ? void 0 : ovDef.short) || "\u94C1\u8DEF"}` : "";
          ctx.fillText(
            `\u{1F6E3} ${b.isBridge ? "\u8DE8\u6CB3\u9AD8\u901F\u5927\u6865" : (b.elevation || 0) > 0 ? "\u9AD8\u67B6\u5FEB\u901F\u8DEF" : "\u53CC\u5411\u57CE\u5E02\u5FEB\u901F\u8DEF"}${crossTxt} \xB7 \u4EA4\u901A ${eng.stats.trafficScore || 85}%`,
            tx,
            midY,
            cardW - 104
          );
          ctx.fillStyle = "#CBD5E1";
          ctx.font = `600 10px ${FONT}`;
          ctx.fillText(
            ov ? "\u2728 \u516C\u94C1\u5DF2\u8FDE\u901A\uFF01\u53EF\u70B9\u51FB\u4E0B\u65B9\u6309\u94AE\u4E00\u952E\u5207\u6362\u8F68\u4EA4\u6807\u9AD8\uFF08\u9AD8\u67B6/\u5E73\u4EA4/\u96A7\u9053\uFF09" : "\u26A1 48\xD748 \u8DE8\u533A\u7269\u6D41\u4E0E\u901A\u52E4\u52A8\u8109\uFF0C\u663E\u8457\u5206\u6D41\u4E2D\u5FC3\u57CE\u533A\u8F66\u6D41\u5E76\u63D0\u5347\u5546\u4E1A\u6548\u7387",
            tx,
            midY + 21,
            cardW - 104
          );
        } else {
          const ov = tile.trackOverlay;
          const ovDef = ov ? FACILITY_MAP[ov.id] : null;
          const crossTxt = ov ? (ov.elevation || 0) === 0 ? `\u{1F6A7} ${(ovDef == null ? void 0 : ovDef.short) || "\u94C1\u8DEF"}\u5E73\u4EA4\u9053\u53E3 \xB7 ` : (ov.elevation || 0) > 0 ? `\u{1F309} ${(ovDef == null ? void 0 : ovDef.short) || "\u8F68\u4EA4"}+${ov.elevation}m\u4E0A\u8DE8 \xB7 ` : `\u{1F687} ${(ovDef == null ? void 0 : ovDef.short) || "\u8F68\u4EA4"}${ov.elevation}m\u4E0B\u7A7F \xB7 ` : "";
          ctx.fillText(
            `\u{1F6E3} ${crossTxt}${b.roadConnected ? "\u5DF2\u5E76\u5165\u5E02\u653F\u5385\u4E3B\u5E72\u7F51 (+8%\u7A0E)" : "\u26A0 \u5B64\u7ACB\u8DEF\u6BB5\uFF08\u8BF7\u8FDE\u901A\u4E3B\u8DEF\uFF09"} \xB7 \u4EA4\u901A ${eng.stats.trafficScore || 85}%`,
            tx,
            midY,
            cardW - 104
          );
          ctx.fillStyle = "#CBD5E1";
          ctx.font = `600 10px ${FONT}`;
          ctx.fillText(
            ov ? "\u2728 \u516C\u94C1\u53CC\u5411\u5B89\u5168\u4E92\u901A\uFF0C\u5217\u8F66\u7ECF\u8FC7\u81EA\u52A8\u843D\u6746\u793A\u8B66 \xB7 \u53EF\u4E00\u952E\u8C03\u6574\u8F68\u4EA4\u6807\u9AD8" : b.id === "bus_stop" ? `\u{1F68C} TOD \u8F90\u5C04 ${def.radius} \u683C \xB7 \u5DF2\u670D\u52A1 ${b.coveredBuildings || 0} \u5904\u5546\u4F4F\u5EFA\u7B51` : b.id === "avenue" ? "\u{1F33F} \u6797\u836B\u9053\u81EA\u5E26 1.8 \u683C\u5438\u6C61\u51C0\u5316\u5E76\u7F13\u89E3\u4EA4\u901A\u62E5\u5835" : "\u{1F4A1} \u5E02\u957F Lv.2 \u8D77\u53EF\u4E00\u952E\u5347\u7EA7\u4E3A\u6CD5\u5F0F\u6797\u836B\u5927\u9053\uFF0C\u5927\u5E45\u51CF\u566A\u63D0\u901F",
            tx,
            midY + 21,
            cardW - 104
          );
        }
      } else {
        const d = eng.stats.cityDimensions || {};
        ctx.fillStyle = "#FEF08A";
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(
          b.id === "city_hall" ? `\u{1F3C5} \u7EFC\u5408 ${eng.stats.cityGrade} \u7EA7 (${eng.stats.cityScoreAvg}\u5206) \xB7 \u5B9C\u5C45${d.livability} \u7ECF\u6D4E${d.economy} \u751F\u6001${d.ecology} \u4EA4\u901A${d.traffic} \u79D1\u6559${d.innovation}` : `\u2728 \u5947\u89C2\u5730\u6807 \xB7 \u5168\u57CE\u5E78\u798F +${def.globalHappy || 0} \xB7 \u6587\u65C5 +$${def.tourism || 0}/\u65E5${def.globalScrub ? ` \xB7 \u5168\u57CE\u964D\u6C61 -${def.globalScrub}` : ""}`,
          tx,
          midY,
          cardW - 104
        );
        ctx.fillStyle = "#CBD5E1";
        ctx.font = `600 10px ${FONT}`;
        ctx.fillText(
          b.id === "city_hall" ? `\u6BCF\u65E5\u5E02\u653F\u62E8\u6B3E +$${((_b = eng.stats.revenueBreakdown) == null ? void 0 : _b.grant) || 65} \xB7 \u5E94\u6025\u6C34\u7535 +${def.powerGen + (b.level - 1) * 16}` : def.desc,
          tx,
          midY + 21,
          cardW - 104
        );
      }
      ctx.fillStyle = "#CBD5E1";
      ctx.font = `600 10px ${FONT}`;
      const noteLine = synergyBadges.length && (role === "residential" || role === "commercial") ? `${synergyBadges.slice(0, 2).join(" ")} \xB7 ${quote.length > 22 ? quote.slice(0, 21) + "\u2026\u300D" : quote}` : quote;
      ctx.fillText(noteLine, cx + 14, cy + 100, cardW - 28);
      const actionBtns = [];
      if (upgradeInfo.cost) {
        actionBtns.push({
          label: upgradeInfo.upgradeToAvenue ? `\u{1F33F} \u5347\u6797\u836B\u9053 $${upgradeInfo.cost}` : `\u2B06 \u5347\u7EA7 $${upgradeInfo.cost}`,
          btnId: "\u5347\u7EA7\u5EFA\u7B51",
          col: upgradeInfo.canUpgrade ? "#10B981" : "#334155",
          disabled: !upgradeInfo.canUpgrade,
          fn: () => game2.upgradeSelected()
        });
      }
      const elevTarget = def.isTrack && def.supportsElevation ? b : tile.trackOverlay && ((_c = FACILITY_MAP[tile.trackOverlay.id]) == null ? void 0 : _c.isTrack) && ((_d = FACILITY_MAP[tile.trackOverlay.id]) == null ? void 0 : _d.supportsElevation) ? tile.trackOverlay : null;
      if (elevTarget) {
        const curElev = elevTarget.elevation || 0;
        const isWaterTile = tile.terrain === "water" || !!elevTarget.isBridge;
        const isCrossing = elevTarget === tile.trackOverlay;
        if (curElev !== 10) {
          actionBtns.push({
            label: isCrossing ? "\u2B06\u8F68\u9AD8\u67B6 $20" : "\u2B06 \u9AD8\u67B6 $20",
            btnId: "\u8F68\u9053\u9AD8\u67B6",
            col: eng.cash >= 20 ? "#0284C7" : "#334155",
            disabled: eng.cash < 20,
            fn: () => game2.setSelectedTrackElevation(10)
          });
        }
        if (curElev !== 0) {
          actionBtns.push({
            label: isCrossing ? "\u2501\u5E73\u4EA4 $20" : "\u2501 \u5730\u9762 $20",
            btnId: "\u8F68\u9053\u5730\u9762",
            col: eng.cash >= 20 ? "#0EA5E9" : "#334155",
            disabled: eng.cash < 20,
            fn: () => game2.setSelectedTrackElevation(0)
          });
        }
        if (curElev !== -10 && !isWaterTile) {
          actionBtns.push({
            label: isCrossing ? "\u2B07\u8F68\u96A7\u9053 $20" : "\u2B07 \u96A7\u9053 $20",
            btnId: "\u8F68\u9053\u96A7\u9053",
            col: eng.cash >= 20 ? "#4F46E5" : "#334155",
            disabled: eng.cash < 20,
            fn: () => game2.setSelectedTrackElevation(-10)
          });
        }
      }
      if (specialAction) {
        const compactSp = specialAction.kind === "ecoFilter" ? "\u2728 \u6EE4\u7F51 $120" : eng.festivalCooldown > 0 ? `\u{1F386} \u51B7\u5374${eng.festivalCooldown}\u65E5` : "\u{1F386} \u76DB\u4F1A $180";
        actionBtns.push({
          label: compactSp,
          btnId: specialAction.kind === "ecoFilter" ? "\u5B89\u88C5\u73AF\u4FDD\u6EE4\u7F51" : "\u4E3E\u529E\u5E02\u6C11\u76DB\u4F1A",
          col: specialAction.canRun ? specialAction.kind === "ecoFilter" ? "#059669" : "#DB2777" : "#334155",
          disabled: !specialAction.canRun,
          fn: () => specialAction.kind === "ecoFilter" ? game2.installEcoFilterSelected() : game2.hostFestivalSelected()
        });
      }
      if (b.id === "city_hall") {
        actionBtns.push({
          label: "\u{1F4D6} \u6CD5\u5178",
          btnId: "\u6CD5\u5178",
          col: "#0284C7",
          disabled: false,
          fn: () => game2.openRules("core")
        });
        actionBtns.push({
          label: "\u{1F3DB} \u8D22\u653F",
          btnId: "\u5E02\u653F",
          col: "#6366F1",
          disabled: false,
          fn: () => game2.openOverlay("policy")
        });
      }
      actionBtns.push({
        label: "\u{1F4D6} \u77E5\u8BC6\u5361",
        btnId: "\u57CE\u89C4\u77E5\u8BC6\u5361",
        col: "#7C3AED",
        disabled: false,
        fn: () => game2.openKnowledgeForSelected()
      });
      if (!def.indestructible || tile.trackOverlay) {
        const ovDef = tile.trackOverlay ? FACILITY_MAP[tile.trackOverlay.id] : null;
        const refund = ovDef ? Math.round((ovDef.cost || 60) * 0.5) : Math.round(def.cost * 0.5);
        actionBtns.push({
          label: ovDef ? `\u62C6\u8F68 +$${refund}` : `\u62C6\u9664 +$${refund}`,
          btnId: "\u62C6\u9664\u5F53\u524D",
          col: "#DC2626",
          disabled: false,
          fn: () => game2.bulldozeSelected()
        });
      }
      const rowY = cy + 118;
      const gap = 6;
      const bw = Math.floor((cardW - 24 - gap * (actionBtns.length - 1)) / Math.max(1, actionBtns.length));
      actionBtns.forEach((ab, i) => {
        const bx = cx + 12 + i * (bw + gap);
        roundRect(ctx, bx, rowY, bw, 32, 9);
        ctx.fillStyle = ab.col;
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 11px ${FONT}`;
        ctx.fillText(ab.label, bx + bw / 2, rowY + 16.5, bw - 8);
        this._addBtn(bx, rowY, bw, 32, ab.btnId, ab.fn, ab.disabled);
      });
      ctx.restore();
    }
    // ============ 8. 章节 01 开场画卷 & 交互式引导层（顾问气泡 + 任务胶囊 + 动效小手） ============
    _renderChapterIntro(ctx, game2, H) {
      const W = this.W;
      const g = game2.guideline;
      const st = g.currentStep;
      const alpha = g.introTimer < 0.25 ? g.introTimer / 0.25 : g.introTimer > 1.85 ? Math.max(0, (2.2 - g.introTimer) / 0.35) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(10, 18, 12, 0.52)";
      ctx.fillRect(0, 0, W, H);
      const cy = H * 0.48;
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 30px ${FONT}`;
      ctx.fillText(st.chapter, W / 2, cy - 160);
      const lg = ctx.createLinearGradient(W * 0.15, 0, W * 0.85, 0);
      lg.addColorStop(0, "rgba(255,255,255,0)");
      lg.addColorStop(0.5, "rgba(255,255,255,0.88)");
      lg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.strokeStyle = lg;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(W * 0.15, cy - 134);
      ctx.lineTo(W * 0.85, cy - 134);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.font = `600 13px ${FONT}`;
      ctx.fillText("\u7AE0\u8282", W / 2, cy - 114);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 24px ${FONT}`;
      ctx.fillText(`-  ${st.chapterTitle}  -`, W / 2, cy - 82);
      const introImg = this.assets ? this.assets.getSheet("intro") : null;
      const iw = Math.min(360, W - 48);
      const ih = Math.min(236, Math.round(H * 0.38));
      const ix = (W - iw) / 2;
      const iy = cy - 46;
      if (introImg) {
        ctx.save();
        roundRect(ctx, ix, iy, iw, ih, 26);
        ctx.clip();
        ctx.drawImage(introImg, ix, iy, iw, ih);
        const fg = ctx.createRadialGradient(W / 2, iy + ih / 2, iw * 0.25, W / 2, iy + ih / 2, iw * 0.62);
        fg.addColorStop(0, "rgba(0,0,0,0)");
        fg.addColorStop(1, "rgba(10,18,12,0.72)");
        ctx.fillStyle = fg;
        ctx.fillRect(ix, iy, iw, ih);
        ctx.restore();
      }
      roundRect(ctx, W / 2 - 96, iy + ih + 14, 192, 26, 13);
      ctx.fillStyle = "rgba(10, 18, 28, 0.62)";
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText("\u8F7B\u89E6\u5C4F\u5E55\u7ACB\u5373\u5F00\u59CB\u5EFA\u57CE", W / 2, iy + ih + 27);
      ctx.restore();
    }
    _renderGuideline(ctx, game2, H) {
      const g = game2.guideline;
      const st = g.currentStep;
      if (!st) return;
      const t = game2.vfx.time;
      const eng = game2.engine;
      if (!game2.buildPanel) {
        const cardX = this.isLandscape ? game2.infoPanelOpen || game2.overlayMode !== "normal" ? 236 : 16 : 12;
        const cardY = this.isLandscape ? 58 : 108;
        const cardW = 326;
        const cardH = 66;
        roundRect(ctx, cardX + 26, cardY, cardW - 26, cardH, 12);
        ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
        ctx.fill();
        ctx.strokeStyle = "rgba(203, 213, 225, 0.9)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        const advSp = this.assets ? this.assets.getSprite("adv_secretary") : null;
        if (advSp) {
          const aw = 78;
          const ah = aw * (advSp.h / advSp.w);
          ctx.drawImage(advSp.img, advSp.x, advSp.y, advSp.w, advSp.h, cardX - 2, cardY + cardH - ah + 2, aw, ah);
        }
        const speech = st.speech(eng.cityName);
        ctx.textAlign = "left";
        ctx.fillStyle = "#1E293B";
        ctx.font = `600 12px ${FONT}`;
        const lines = [speech.slice(0, 18), speech.slice(18, 36), speech.slice(36)].filter(Boolean);
        lines.slice(0, 3).forEach((ln, idx) => {
          ctx.fillText(ln, cardX + 78, cardY + 18 + idx * 17, cardW - 88);
        });
        const skipX = cardX + cardW - 62;
        const skipY = cardY + cardH + 6;
        roundRect(ctx, skipX, skipY, 62, 22, 11);
        ctx.fillStyle = "rgba(15, 23, 42, 0.68)";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#F8FAFC";
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText("\u8DF3\u8FC7 >>", skipX + 31, skipY + 11.5);
        this._addBtn(skipX, skipY, 62, 22, "\u8DF3\u8FC7\u5F15\u5BFC", () => game2.skipGuideline());
      }
      if (!game2.buildPanel && st.id !== "road") {
        const prog = g.getProgress(eng);
        const ready = g.readyToClaim || st.id === "finale";
        const pillY = this.isLandscape ? H - 118 : H - 150;
        const text = st.id === "finale" ? `\u{1F381} \u9886\u53D6 $${GUIDELINE_REWARD} \u5EFA\u57CE\u542F\u52A8\u91D1` : `${st.shortTask} (${prog.cur}/${prog.target})`;
        ctx.font = `800 13px ${FONT}`;
        const pw = Math.min(268, Math.max(198, ctx.measureText(text).width + 74));
        roundRect(ctx, 16, pillY, pw, 44, 22);
        ctx.fillStyle = ready ? "rgba(22, 163, 74, 0.94)" : "rgba(15, 29, 52, 0.84)";
        ctx.fill();
        ctx.strokeStyle = ready ? "#86EFAC" : "rgba(255, 255, 255, 0.65)";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = "#0EA5E9";
        ctx.beginPath();
        ctx.arc(38, pillY + 22, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.font = `700 16px ${FONT}`;
        ctx.fillText("\u{1F4B5}", 38, pillY + 23);
        ctx.textAlign = "left";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 13px ${FONT}`;
        ctx.fillText(text, 64, pillY + 22.5, pw - 74);
        if (ready) {
          ctx.fillStyle = "#22C55E";
          ctx.beginPath();
          ctx.arc(16 + pw - 6, pillY + 22, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = "#FFFFFF";
          ctx.font = `900 16px ${FONT}`;
          ctx.fillText("\u2713", 16 + pw - 6, pillY + 23);
        }
        this._uiRects.missionPill = { x: 16, y: pillY, w: pw, h: 44 };
        this._addBtn(16, pillY, pw, 44, st.id === "finale" ? "\u9886\u53D6\u5F15\u5BFC\u5956\u52B1" : "\u5F15\u5BFC\u4EFB\u52A1", () => game2.focusGuidelineAction());
      }
      if (this._confirmBtnRect) {
        this._drawPointerHand(ctx, this._confirmBtnRect.x, this._confirmBtnRect.y + 8, t);
      } else if (g.readyToClaim || st.id === "visit" || st.id === "finale") {
        const mp = this._uiRects.missionPill;
        if (mp) this._drawPointerHand(ctx, mp.x + mp.w - 10, mp.y + mp.h + 4, t);
      } else if (!game2.buildPanel) {
        const btnKey = st.id === "road" ? "btn:road" : st.id === "residential" ? "btn:zones" : this.isLandscape ? st.id === "power" ? "btn:power" : "btn:water" : "btn:services_menu";
        const rect = this._uiRects[btnKey];
        if (rect) this._drawPointerHand(ctx, rect.x + rect.w * 0.55, rect.y + rect.h * 0.6, t);
      } else if (game2.buildPanel === "services_menu") {
        const key = st.id === "power" ? "svc:power" : "svc:water";
        const rect = this._uiRects[key];
        if (rect) this._drawPointerHand(ctx, rect.x + rect.w * 0.55, rect.y + rect.h * 0.5, t);
      } else if (game2.buildPanel === "road" && !game2.pendingRoad) {
        const targets = g.getTargetTiles(eng);
        if (targets.length >= 2) {
          const p0 = this.gridToScreen(targets[0].x, targets[0].y, game2.camera, H);
          const p1 = this.gridToScreen(targets[targets.length - 1].x, targets[targets.length - 1].y, game2.camera, H);
          const slide = (Math.sin(t * 2.4 - Math.PI / 2) + 1) * 0.5;
          this._drawPointerHand(ctx, p0[0] + (p1[0] - p0[0]) * slide, p0[1] + (p1[1] - p0[1]) * slide, t);
        }
      } else if (game2.buildPanel && !game2.pendingPlacement && st.facility) {
        const rect = this._uiRects[`fac:${st.facility}`];
        if (rect) this._drawPointerHand(ctx, rect.x + rect.w * 0.55, rect.y + rect.h * 0.5, t);
      }
    }
    _drawPointerHand(ctx, x, y, t) {
      const bob = Math.sin(t * 6.2) * 5;
      const hx = x + 6;
      const hy = y + 8 + bob;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(-0.35);
      const rp = posMod(t * 1.6, 1);
      ctx.strokeStyle = `rgba(254, 240, 138, ${Math.max(0, 1 - rp) * 0.9})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-4, -8, Math.max(0.5, 4 + rp * 14), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#FDBA8C";
      ctx.strokeStyle = "#7C2D12";
      ctx.lineWidth = 1.6;
      roundRect(ctx, -6, -12, 7.5, 18, 3.8);
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, -9, 2, 18, 15, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // ============ 9. 示范大都会观摩模式控件（对应视频 01:21~01:44：顾问寄语 + 右下单枚蓝色圆形返回钮 ↩） ============
    _renderShowcaseControls(ctx, game2, H) {
      const W = this.W;
      const t = game2.vfx.time;
      const night = game2.activeEngine ? game2.activeEngine.getNightFactor() : 0;
      const cardX = 14;
      const cardY = this.isLandscape ? 58 : 108;
      const cardW = 342;
      const cardH = 60;
      roundRect(ctx, cardX + 26, cardY, cardW - 26, cardH, 12);
      ctx.fillStyle = night > 0.3 ? "rgba(226, 232, 240, 0.94)" : "rgba(255, 255, 255, 0.96)";
      ctx.fill();
      ctx.strokeStyle = night > 0.3 ? "rgba(125, 211, 252, 0.55)" : "rgba(125, 211, 252, 0.8)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      const advSp = this.assets ? this.assets.getSprite("adv_secretary") : null;
      if (advSp) {
        const aw = 74;
        const ah = aw * (advSp.h / advSp.w);
        ctx.drawImage(advSp.img, advSp.x, advSp.y, advSp.w, advSp.h, cardX - 2, cardY + cardH - ah + 2, aw, ah);
      }
      ctx.textAlign = "left";
      ctx.fillStyle = "#1E293B";
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText("48\xD748 \u5929\u9645\u6E7E\u793A\u8303\u5927\u90FD\u4F1A\uFF1A\u8DE8\u6CB3\u94C1\u8DEF\u4E0E", cardX + 76, cardY + 21);
      ctx.fillText("\u5730\u4E0A\u9AD8\u67B6\u8F7B\u8F68\u8D2F\u901A\u5168\u57CE\uFF0C\u53EF\u81EA\u7531\u6F2B\u6E38\uFF01", cardX + 76, cardY + 41);
      const bx = W - 50;
      const by = H - 56;
      const r = 28;
      const pulse = 1 + Math.sin(t * 5) * 0.08;
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, (r + 5) * pulse, 0, Math.PI * 2);
      ctx.stroke();
      const g = ctx.createLinearGradient(bx, by - r, bx, by + r);
      g.addColorStop(0, "#38BDF8");
      g.addColorStop(1, "#0284C7");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 26px ${FONT}`;
      ctx.fillText("\u21A9", bx, by + 2);
      ctx.restore();
      this._addBtn(bx - r, by - r, r * 2, r * 2, "\u8FD4\u56DE\u57CE\u5E02", () => game2.exitShowcase());
    }
    // ============ 10. 「城市观摩」确认弹窗 & 圆形天际线传送门 ============
    _renderVisitConfirmModal(ctx, game2, H) {
      const W = this.W;
      ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
      ctx.fillRect(0, 0, W, H);
      const mw = 356;
      const mh = 188;
      const mx = (W - mw) / 2;
      const my = (H - mh) / 2;
      roundRect(ctx, mx, my, mw, mh, 18);
      ctx.fillStyle = "#F0F9FF";
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.4;
      ctx.stroke();
      roundRect(ctx, mx, my, mw, 46, 18);
      const hg = ctx.createLinearGradient(mx, my, mx, my + 46);
      hg.addColorStop(0, "#38BDF8");
      hg.addColorStop(1, "#0284C7");
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.fillRect(mx, my + 24, mw, 22);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 17px ${FONT}`;
      ctx.fillText("\u57CE\u5E02\u89C2\u6469", W / 2, my + 24);
      this._drawCloseBtn(ctx, mx + mw - 40, my + 8, () => game2.closeOverlay());
      ctx.fillStyle = "#334155";
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText("\u5373\u5C06\u524D\u5F80\u5176\u4ED6\u5E02\u957F\u7684\u6A21\u62DF\u57CE\u5E02\u89C2\u6469", W / 2, my + 88);
      const bw = 148;
      const bh = 44;
      const bx = W / 2 - bw / 2;
      const by = my + mh - 62;
      roundRect(ctx, bx, by, bw, bh, 12);
      const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
      bg.addColorStop(0, "#65A30D");
      bg.addColorStop(1, "#4D7C0F");
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = "#BEF264";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 16px ${FONT}`;
      ctx.fillText("\u786E\u8BA4", W / 2, by + bh / 2);
      this._addBtn(bx, by, bw, bh, "\u786E\u8BA4\u89C2\u6469", () => game2.enterShowcase());
    }
    _renderPortalWipe(ctx, portal, H, t) {
      const W = this.W;
      const p = Math.min(1, portal.t / portal.dur);
      const alpha = portal.phase === "in" ? p : 1 - p;
      ctx.save();
      ctx.globalAlpha = alpha;
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#0B2F52");
      bg.addColorStop(0.5, "#2587B0");
      bg.addColorStop(1, "#68DFCE");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      const cx = W / 2;
      const cy = H * 0.46;
      const r = 118 + Math.sin(alpha * Math.PI * 0.5) * 14;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
      ctx.fill();
      const portalImg = this.assets ? this.assets.getSheet("portal") : null;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      if (portalImg) {
        ctx.drawImage(portalImg, cx - r, cy - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = "#BAE6FD";
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      ctx.restore();
      for (let i = 0; i < 10; i++) {
        const a = Math.PI * 2 * i / 10 + t * 1.2;
        ctx.fillStyle = "#FEF9C3";
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * (r + 28), cy + Math.sin(a) * (r + 28), 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // ============ 11. 飞向顶部 HUD 的金币/绿钞/XP粉星/蓝人口流光 ============
    _renderHudFlyers(ctx, vfx) {
      for (const f of vfx.hudFlyers) {
        if (f.delay > 0) continue;
        const p = Math.min(1, f.t / f.dur);
        const ease = 1 - Math.pow(1 - p, 3);
        const x = f.x0 + (f.x1 - f.x0) * ease;
        const y = f.y0 + (f.y1 - f.y0) * ease - Math.sin(p * Math.PI) * 38;
        ctx.save();
        if (f.kind === "bill") {
          roundRect(ctx, x - 9, y - 5, 18, 10, 3);
          ctx.fillStyle = "#22C55E";
          ctx.fill();
          ctx.strokeStyle = "#DCFCE7";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        } else if (f.kind === "xp") {
          ctx.fillStyle = "#F472B6";
          ctx.beginPath();
          ctx.arc(x, y, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 1.3;
          ctx.stroke();
        } else if (f.kind === "pop") {
          ctx.fillStyle = "#38BDF8";
          ctx.beginPath();
          ctx.arc(x, y, 5.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "#FACC15";
          ctx.beginPath();
          ctx.arc(x, y, 6.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#FEF9C3";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    _renderBanners(ctx, game2) {
      const W = this.W;
      const baseTop = this.isLandscape ? 58 : 186;
      const bw = Math.min(360, W - 96);
      const bx = (W - bw) / 2;
      game2.vfx.banners.forEach((b, i) => {
        const a = b.t < 0.2 ? b.t / 0.2 : b.t > b.dur - 0.35 ? Math.max(0, (b.dur - b.t) / 0.35) : 1;
        const y = baseTop + i * 50;
        ctx.save();
        ctx.globalAlpha = a;
        roundRect(ctx, bx, y, bw, 42, 14);
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.fill();
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = b.color;
        ctx.font = `800 13px ${FONT}`;
        ctx.fillText(b.text, W / 2, y + (b.sub ? 15 : 21), bw - 18);
        if (b.sub) {
          ctx.fillStyle = "#E2E8F0";
          ctx.font = `600 10.5px ${FONT}`;
          ctx.fillText(b.sub, W / 2, y + 31, bw - 18);
        }
        ctx.restore();
      });
    }
    // ============ 12. 完整市政弹窗（财政法令 / 晋升任务 / 请愿 / 菜单 / 地图首页，全宽屏居中自适应） ============
    _renderPolicyModal(ctx, game2, H) {
      const W = this.W;
      const eng = game2.engine;
      const st = eng.stats;
      ctx.fillStyle = "rgba(2, 6, 23, 0.78)";
      ctx.fillRect(0, 0, W, H);
      const mw = Math.min(480, W - 32);
      const mh = Math.min(568, H - 30);
      const mx = (W - mw) / 2;
      const my = (H - mh) / 2;
      roundRect(ctx, mx, my, mw, mh, 18);
      ctx.fillStyle = "#0F172A";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#F8FAFC";
      ctx.font = `800 18px ${FONT}`;
      ctx.fillText("\u{1F3DB} \u5E02\u653F\u8D22\u653F\u4E0E\u6CD5\u4EE4", mx + 20, my + 28);
      this._drawCloseBtn(ctx, mx + mw - 46, my + 12, () => game2.closeOverlay());
      ctx.textAlign = "left";
      const revY = my + 54;
      roundRect(ctx, mx + 16, revY, mw - 32, 86, 12);
      ctx.fillStyle = "rgba(30,41,59,0.88)";
      ctx.fill();
      ctx.fillStyle = "#4ADE80";
      ctx.font = `700 12.5px ${FONT}`;
      ctx.fillText(`\u65E5\u6536\u5165 +$${st.revenue} \xB7 \u65E5\u652F\u51FA -$${st.upkeep} \xB7 \u51C0\u6536\u76CA ${st.netIncome >= 0 ? "+" : ""}$${st.netIncome}/\u65E5`, mx + 28, revY + 28);
      ctx.fillStyle = "#94A3B8";
      ctx.font = `600 11px ${FONT}`;
      ctx.fillText(
        `\u7A0E\u7387 ${eng.taxRate}% \xB7 \u5E78\u798F ${st.happiness}% \xB7 \u4EA4\u901A ${st.trafficScore || 85}% \xB7 \u7EFF\u7535 ${Math.round((st.cleanEnergyRatio || 0) * 100)}%`,
        mx + 28,
        revY + 58
      );
      const taxY = revY + 102;
      ctx.fillStyle = "#E2E8F0";
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText("\u5E02\u6C11\u4E0E\u4F01\u4E1A\u7A0E\u7387", mx + 18, taxY);
      const tw = (mw - 48) / 3;
      TAX_LEVELS.forEach((tx, idx) => {
        const bx = mx + 16 + idx * (tw + 8);
        const active = eng.taxRate === tx.rate;
        roundRect(ctx, bx, taxY + 14, tw, 46, 10);
        ctx.fillStyle = active ? "#0284C7" : "rgba(30,41,59,0.9)";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 13px ${FONT}`;
        ctx.fillText(tx.label, bx + tw / 2, taxY + 37);
        this._addBtn(bx, taxY + 14, tw, 46, `\u7A0E\u7387:${tx.rate}%`, () => game2.setTaxRate(tx.rate));
      });
      const polY = taxY + 76;
      ctx.textAlign = "left";
      ctx.fillStyle = "#E2E8F0";
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText("\u5E02\u653F\u6CD5\u4EE4\uFF08\u5B9E\u65F6\u751F\u6548\uFF09", mx + 18, polY);
      POLICIES.forEach((p, idx) => {
        const stepY = mh < 550 ? 44 : 49;
        const py = polY + 12 + idx * stepY;
        const locked = p.tier > eng.mayorTier;
        const on = !!eng.policies[p.id];
        roundRect(ctx, mx + 16, py, mw - 32, stepY - 6, 10);
        ctx.fillStyle = on ? "rgba(6, 78, 59, 0.78)" : "rgba(30, 41, 59, 0.85)";
        ctx.fill();
        ctx.textAlign = "left";
        ctx.fillStyle = locked ? "#64748B" : "#F8FAFC";
        ctx.font = `700 12px ${FONT}`;
        ctx.fillText(`${p.name}\uFF08$${p.upkeep}/\u65E5\uFF09`, mx + 28, py + 14);
        ctx.fillStyle = "#94A3B8";
        ctx.font = `500 10px ${FONT}`;
        ctx.fillText(p.desc, mx + 28, py + 28);
        const swX = mx + mw - 86;
        roundRect(ctx, swX, py + 6, 60, 26, 13);
        ctx.fillStyle = locked ? "#334155" : on ? "#10B981" : "#475569";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `700 11px ${FONT}`;
        ctx.fillText(locked ? `Lv.${p.tier}` : on ? "\u5DF2\u542F\u7528" : "\u542F\u7528", swX + 30, py + 19);
        this._addBtn(mx + 16, py, mw - 32, stepY - 6, `\u6CD5\u4EE4:${p.name}`, () => game2.togglePolicy(p.id), locked);
      });
      const bondY = my + mh - 50;
      const canBond = eng.bonds.length < 2;
      const needBailout = eng.cash < 0;
      if (needBailout) {
        const halfW = (mw - 40) / 2;
        roundRect(ctx, mx + 16, bondY, halfW, 38, 11);
        ctx.fillStyle = canBond ? "#B45309" : "#334155";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FEF3C7";
        ctx.font = `800 12px ${FONT}`;
        ctx.fillText(canBond ? `\u{1F4B0} \u5E02\u653F\u503A +$1500 (${eng.bonds.length}/2)` : "\u503A\u5238\u4E0A\u9650 (2/2)", mx + 16 + halfW / 2, bondY + 19);
        this._addBtn(mx + 16, bondY, halfW, 38, "\u53D1\u884C\u5E02\u653F\u503A", () => game2.issueBond(), !canBond);
        const bx2 = mx + 24 + halfW;
        roundRect(ctx, bx2, bondY, halfW, 38, 11);
        ctx.fillStyle = "#DC2626";
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 12px ${FONT}`;
        ctx.fillText("\u{1F198} \u5E02\u8BAE\u4F1A\u7EBE\u56F0 +$1200", bx2 + halfW / 2, bondY + 19);
        this._addBtn(bx2, bondY, halfW, 38, "\u5E94\u6025\u7EBE\u56F0", () => game2.applyBailout());
      } else {
        roundRect(ctx, mx + 16, bondY, mw - 32, 38, 11);
        ctx.fillStyle = canBond ? "#B45309" : "#334155";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FEF3C7";
        ctx.font = `800 13px ${FONT}`;
        ctx.fillText(canBond ? `\u{1F4B0} \u53D1\u884C\u5E02\u653F\u5EFA\u8BBE\u503A\u5238 +$1,500\uFF08\u5728\u8D37 ${eng.bonds.length}/2\uFF09` : "\u5E02\u653F\u503A\u5238\u5DF2\u8FBE\u4E0A\u9650\uFF082/2\uFF09", W / 2, bondY + 19);
        this._addBtn(mx + 16, bondY, mw - 32, 38, "\u53D1\u884C\u5E02\u653F\u503A", () => game2.issueBond(), !canBond);
      }
    }
    _renderQuestsModal(ctx, game2, H) {
      const W = this.W;
      const eng = game2.engine;
      const curTier = MAYOR_TIERS[Math.max(0, eng.mayorTier - 1)];
      const nextTier = MAYOR_TIERS[eng.mayorTier] || null;
      ctx.fillStyle = "rgba(2, 6, 23, 0.78)";
      ctx.fillRect(0, 0, W, H);
      const mw = Math.min(480, W - 32);
      const mh = Math.min(572, H - 30);
      const mx = (W - mw) / 2;
      const my = (H - mh) / 2;
      roundRect(ctx, mx, my, mw, mh, 18);
      ctx.fillStyle = "#0F172A";
      ctx.fill();
      ctx.strokeStyle = "rgba(52, 211, 153, 0.48)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#F8FAFC";
      ctx.font = `800 18px ${FONT}`;
      ctx.fillText("\u{1F4CB} \u5E02\u957F\u664B\u5347\u4E0E\u5EFA\u8BBE\u76EE\u6807", mx + 20, my + 28);
      this._drawCloseBtn(ctx, mx + mw - 46, my + 12, () => game2.closeOverlay());
      ctx.textAlign = "left";
      const ty = my + 54;
      roundRect(ctx, mx + 16, ty, mw - 32, 74, 12);
      ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
      ctx.fill();
      ctx.fillStyle = curTier.badgeColor;
      ctx.font = `800 15px ${FONT}`;
      ctx.fillText(`\u5F53\u524D\u5934\u8854\uFF1ALv.${curTier.tier} ${curTier.title}`, mx + 28, ty + 24);
      ctx.fillStyle = "#CBD5E1";
      ctx.font = `600 11.5px ${FONT}`;
      ctx.fillText(nextTier ? `\u4E0B\u4E00\u7EA7 Lv.${nextTier.tier} ${nextTier.title}\uFF1A${nextTier.reqText}` : "\u{1F3C6} \u5DF2\u8363\u81BA\u6700\u9AD8\u300C\u56FD\u9645\u540D\u57CE\u300D\u4F20\u5947\u5E02\u957F\uFF01", mx + 28, ty + 52);
      const quests = eng.getQuestStates();
      const listY = ty + 88;
      const rowH = Math.min(54, Math.floor((mh - 156) / quests.length));
      quests.forEach((q, idx) => {
        const y = listY + idx * rowH;
        roundRect(ctx, mx + 16, y, mw - 32, rowH - 6, 10);
        ctx.fillStyle = q.canClaim ? "rgba(6, 95, 70, 0.8)" : "rgba(30, 41, 59, 0.85)";
        ctx.fill();
        ctx.textAlign = "left";
        ctx.fillStyle = q.claimed ? "#64748B" : "#F8FAFC";
        ctx.font = `700 12px ${FONT}`;
        ctx.fillText(`${q.claimed ? "\u2713 " : ""}${q.title} \xB7 ${q.desc}`, mx + 26, y + (rowH - 6) * 0.36);
        ctx.fillStyle = "#94A3B8";
        ctx.font = `600 10px ${FONT}`;
        ctx.fillText(`\u8FDB\u5EA6\uFF1A${q.progressText}`, mx + 26, y + (rowH - 6) * 0.74);
        const bx = mx + mw - 96;
        roundRect(ctx, bx, y + 7, 72, rowH - 20, 8);
        ctx.fillStyle = q.canClaim ? "#10B981" : "#334155";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 11px ${FONT}`;
        ctx.fillText(q.canClaim ? `\u9886 $${q.reward}` : q.claimed ? "\u5DF2\u5B8C\u6210" : `$${q.reward}`, bx + 36, y + (rowH - 6) / 2);
        if (q.canClaim) this._addBtn(mx + 16, y, mw - 32, rowH - 6, `\u9886\u53D6:${q.title}`, () => game2.claimQuest(q.id));
      });
    }
    _renderEventModal(ctx, game2, H) {
      const W = this.W;
      const ev = game2.engine.pendingEvent;
      ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
      ctx.fillRect(0, 0, W, H);
      const mw = 424;
      const mh = ev.isHearing ? 336 : 292;
      const mx = (W - mw) / 2;
      const my = (H - mh) / 2;
      roundRect(ctx, mx, my, mw, mh, 18);
      ctx.fillStyle = "#0F172A";
      ctx.fill();
      ctx.strokeStyle = ev.isHearing ? "#38BDF8" : "#FBBF24";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = ev.isHearing ? "#7DD3FC" : "#FDE047";
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(ev.isHearing ? "\u{1F3DB} \u57CE\u5E02\u89C4\u5212\u542C\u8BC1\u4F1A \xB7 \u57CE\u89C4\u5B9E\u6218\u51B3\u7B56" : "\u{1F514} \u5E02\u6C11\u8BF7\u613F", mx + 22, my + 28);
      this._drawCloseBtn(ctx, mx + mw - 46, my + 12, () => game2.closeOverlay());
      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 18.5px ${FONT}`;
      ctx.fillText(ev.title, mx + 22, my + 60, mw - 44);
      ctx.fillStyle = "#CBD5E1";
      ctx.font = `500 12.5px ${FONT}`;
      const descLines = wrapLines(ctx, ev.desc, mw - 44, 3);
      descLines.forEach((ln, i) => ctx.fillText(ln, mx + 22, my + 90 + i * 19));
      if (ev.knowledgeNote) {
        const ky = my + 150;
        roundRect(ctx, mx + 20, ky, mw - 40, 44, 10);
        ctx.fillStyle = "rgba(14, 116, 144, 0.25)";
        ctx.fill();
        ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#BAE6FD";
        ctx.font = `600 10.5px ${FONT}`;
        const kLines = wrapLines(ctx, `\u{1F4A1} ${ev.knowledgeNote}`, mw - 56, 2);
        kLines.forEach((ln, i) => ctx.fillText(ln, mx + 28, ky + 14 + i * 16));
      }
      const btnTop = my + mh - 122;
      roundRect(ctx, mx + 20, btnTop, mw - 40, 48, 12);
      ctx.fillStyle = "#0284C7";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 13.5px ${FONT}`;
      ctx.fillText(ev.choiceA.label, W / 2, btnTop + 24);
      this._addBtn(mx + 20, btnTop, mw - 40, 48, "\u6279\u793AA", () => game2.resolveEvent("A"));
      roundRect(ctx, mx + 20, btnTop + 58, mw - 40, 48, 12);
      ctx.fillStyle = "#334155";
      ctx.fill();
      ctx.fillStyle = "#E2E8F0";
      ctx.font = `700 13.5px ${FONT}`;
      ctx.fillText(ev.choiceB.label, W / 2, btnTop + 82);
      this._addBtn(mx + 20, btnTop + 58, mw - 40, 48, "\u6279\u793AB", () => game2.resolveEvent("B"));
    }
    // ============ 12.5 《市长法典》完整规则手册 & 五维城市体检弹窗 ============
    _renderRulesModal(ctx, game2, H) {
      const W = this.W;
      const eng = game2.engine;
      const st = eng.stats;
      ctx.fillStyle = "rgba(2, 6, 23, 0.8)";
      ctx.fillRect(0, 0, W, H);
      const mw = Math.min(520, W - 32);
      const mh = Math.min(600, H - 28);
      const mx = (W - mw) / 2;
      const my = (H - mh) / 2;
      roundRect(ctx, mx, my, mw, mh, 18);
      ctx.fillStyle = "#0F172A";
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.58)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 17.5px ${FONT}`;
      ctx.fillText("\u{1F4D6} \u5E02\u957F\u6CD5\u5178 \xB7 \u5B8C\u6574\u89C4\u5219\u4E0E\u4E94\u7EF4\u4F53\u68C0", mx + 18, my + 28);
      this._drawCloseBtn(ctx, mx + mw - 44, my + 12, () => game2.closeOverlay());
      const dashY = my + 52;
      roundRect(ctx, mx + 14, dashY, mw - 28, 128, 14);
      ctx.fillStyle = "rgba(30, 41, 59, 0.92)";
      ctx.fill();
      ctx.strokeStyle = `${st.cityGradeColor || "#38BDF8"}66`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      const gCx = mx + 56;
      const gCy = dashY + 54;
      ctx.fillStyle = `${st.cityGradeColor || "#38BDF8"}22`;
      ctx.beginPath();
      ctx.arc(gCx, gCy, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = st.cityGradeColor || "#38BDF8";
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = st.cityGradeColor || "#38BDF8";
      ctx.font = `900 28px ${FONT}`;
      ctx.fillText(st.cityGrade || "B", gCx, gCy - 2);
      ctx.fillStyle = "#E2E8F0";
      ctx.font = `700 10px ${FONT}`;
      ctx.fillText(`${st.cityScoreAvg || 65}\u5206`, gCx, gCy + 20);
      ctx.fillStyle = "#94A3B8";
      ctx.font = `700 9.5px ${FONT}`;
      ctx.fillText(st.cityGradeTitle || "\u7A33\u5065\u6210\u957F\u65B0\u57CE", gCx, dashY + 108);
      const dims = st.cityDimensions || {};
      const dimList = [
        { lbl: "\u5B9C\u5C45", val: dims.livability || 70, col: "#10B981" },
        { lbl: "\u7ECF\u6D4E", val: dims.economy || 60, col: "#F59E0B" },
        { lbl: "\u751F\u6001", val: dims.ecology || 75, col: "#22C55E" },
        { lbl: "\u4EA4\u901A", val: dims.traffic || 85, col: "#38BDF8" },
        { lbl: "\u79D1\u6559", val: dims.innovation || 40, col: "#A78BFA" }
      ];
      dimList.forEach((dm, i) => {
        const ry = dashY + 18 + i * 21;
        ctx.textAlign = "left";
        ctx.fillStyle = "#E2E8F0";
        ctx.font = `700 11px ${FONT}`;
        ctx.fillText(dm.lbl, mx + 104, ry);
        const bx = mx + 138;
        const bw = mw - 196;
        roundRect(ctx, bx, ry - 5, bw, 10, 5);
        ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
        ctx.fill();
        roundRect(ctx, bx, ry - 5, Math.max(10, Math.round(bw * (dm.val / 100))), 10, 5);
        ctx.fillStyle = dm.col;
        ctx.fill();
        ctx.textAlign = "right";
        ctx.fillStyle = dm.col;
        ctx.font = `800 10.5px ${FONT}`;
        ctx.fillText(String(dm.val), mx + mw - 24, ry);
      });
      const tabY = dashY + 140;
      const tw = Math.floor((mw - 28 - 4 * 6) / 5);
      MAYOR_RULEBOOK_TABS.forEach((tb, i) => {
        const bx = mx + 14 + i * (tw + 6);
        const active = game2.rulesTab === tb.id;
        roundRect(ctx, bx, tabY, tw, 30, 9);
        ctx.fillStyle = active ? "#0284C7" : "rgba(30, 41, 59, 0.9)";
        ctx.fill();
        ctx.strokeStyle = active ? "#7DD3FC" : "rgba(148, 163, 184, 0.25)";
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = active ? "#FFFFFF" : "#CBD5E1";
        ctx.font = `800 12px ${FONT}`;
        ctx.fillText(tb.short, bx + tw / 2, tabY + 15.5);
        this._addBtn(bx, tabY, tw, 30, `\u89C4\u5219:${tb.short}`, () => game2.setRulesTab(tb.id));
      });
      const curTab = MAYOR_RULEBOOK_TABS.find((t) => t.id === game2.rulesTab) || MAYOR_RULEBOOK_TABS[0];
      ctx.textAlign = "left";
      ctx.fillStyle = "#7DD3FC";
      ctx.font = `800 13.5px ${FONT}`;
      ctx.fillText(curTab.title, mx + 18, tabY + 48);
      const cardStart = tabY + 62;
      const availH = my + mh - cardStart - 54;
      const secGap = 7;
      const secH = Math.floor((availH - secGap * Math.max(0, curTab.sections.length - 1)) / curTab.sections.length);
      curTab.sections.forEach((sec, idx) => {
        const sy = cardStart + idx * (secH + secGap);
        roundRect(ctx, mx + 14, sy, mw - 28, secH, 12);
        ctx.fillStyle = "rgba(30, 41, 59, 0.85)";
        ctx.fill();
        ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
        ctx.lineWidth = 1;
        ctx.stroke();
        const compact = secH < 84;
        ctx.textAlign = "left";
        ctx.fillStyle = "#F8FAFC";
        ctx.font = `800 ${compact ? 12 : 12.5}px ${FONT}`;
        ctx.fillText(sec.head, mx + 26, sy + (compact ? 15 : 18));
        ctx.fillStyle = "#CBD5E1";
        ctx.font = `500 ${compact ? 11 : 11.5}px ${FONT}`;
        const lines = wrapLines(ctx, sec.body, mw - 52, compact ? 3 : 4);
        lines.forEach((ln, li) => ctx.fillText(ln, mx + 26, sy + (compact ? 33 : 38) + li * (compact ? 15 : 17)));
      });
      const footY = my + mh - 46;
      roundRect(ctx, mx + 14, footY, mw - 28, 34, 10);
      ctx.fillStyle = "#7C3AED";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 12.5px ${FONT}`;
      ctx.fillText("\u{1F4DA} \u524D\u5F80\u300A\u57CE\u5E02\u767E\u79D1\u300B\u5B66\u4E60 35 \u5EA7\u5EFA\u7B51\u4E0E\u8F68\u4EA4\u80CC\u540E\u7684\u771F\u5B9E\u57CE\u89C4\u79D1\u5B66 \u2192", W / 2, footY + 17.5);
      this._addBtn(mx + 14, footY, mw - 28, 34, "\u524D\u5F80\u767E\u79D1", () => game2.openAlmanac(null, "cards"));
    }
    // ============ 12.6 《城市百科 · City Almanac》35 张真实城规知识卡 & 10 题互动问答 ============
    _renderAlmanacModal(ctx, game2, H) {
      const W = this.W;
      const eng = game2.engine;
      const scholar = eng.getScholarInfo();
      ctx.fillStyle = "rgba(2, 6, 23, 0.82)";
      ctx.fillRect(0, 0, W, H);
      const mw = Math.min(540, W - 32);
      const mh = Math.min(660, H - 24);
      const mx = (W - mw) / 2;
      const my = (H - mh) / 2;
      roundRect(ctx, mx, my, mw, mh, 18);
      ctx.fillStyle = "#0F172A";
      ctx.fill();
      ctx.strokeStyle = "rgba(167, 139, 250, 0.6)";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 17.5px ${FONT}`;
      ctx.fillText("\u{1F4DA} \u57CE\u5E02\u89C4\u5212\u767E\u79D1 \xB7 City Almanac", mx + 18, my + 26);
      this._drawCloseBtn(ctx, mx + mw - 44, my + 10, () => game2.closeOverlay());
      const rankY = my + 48;
      roundRect(ctx, mx + 14, rankY, mw - 28, 34, 10);
      ctx.fillStyle = "rgba(30, 41, 59, 0.92)";
      ctx.fill();
      ctx.textAlign = "left";
      ctx.fillStyle = scholar.rank.color;
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(`${scholar.rank.badge} ${scholar.rank.title}`, mx + 24, rankY + 17.5);
      ctx.textAlign = "right";
      ctx.fillStyle = "#CBD5E1";
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(
        `\u77E5\u8BC6\u5361 ${scholar.unlocked}/${scholar.total} \xB7 \u73B0\u8C61 ${scholar.discoveries}/${scholar.totalDiscoveries} \xB7 \u95EE\u7B54 ${scholar.solvedQuizzes}/${scholar.totalQuizzes}`,
        mx + mw - 24,
        rankY + 17.5
      );
      const modeY = rankY + 42;
      const halfW = (mw - 36) / 2;
      const modes = [
        { id: "cards", label: "\u{1F4D6} 35 \u5EFA\u7B51\u4E0E\u8F68\u4EA4\u77E5\u8BC6\u5361" },
        { id: "quiz", label: "\u{1F9E0} \u89C4\u5212\u77E5\u8BC6\u5C0F\u8003 (+$200)" }
      ];
      modes.forEach((md, idx) => {
        const bx = mx + 14 + idx * (halfW + 8);
        const active = game2.almanacTab === md.id;
        roundRect(ctx, bx, modeY, halfW, 32, 10);
        ctx.fillStyle = active ? "#7C3AED" : "rgba(30, 41, 59, 0.9)";
        ctx.fill();
        ctx.strokeStyle = active ? "#DDD6FE" : "rgba(148, 163, 184, 0.25)";
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 12px ${FONT}`;
        ctx.fillText(md.label, bx + halfW / 2, modeY + 16.5);
        this._addBtn(bx, modeY, halfW, 32, `\u767E\u79D1:${md.id}`, () => game2.setAlmanacTab(md.id));
      });
      if (game2.almanacTab === "quiz") {
        this._renderAlmanacQuiz(ctx, game2, mx, modeY + 44, mw, my + mh - (modeY + 56));
        return;
      }
      const catY = modeY + 42;
      const cats = [{ id: "all", name: "\u5168\u90E8" }, ...CATEGORIES];
      const cw = Math.floor((mw - 28 - (cats.length - 1) * 4) / cats.length);
      cats.forEach((c, idx) => {
        const bx = mx + 14 + idx * (cw + 4);
        const active = game2.almanacCat === c.id;
        roundRect(ctx, bx, catY, cw, 24, 7);
        ctx.fillStyle = active ? "#0284C7" : "rgba(30, 41, 59, 0.85)";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = active ? "#FFFFFF" : "#94A3B8";
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(c.name, bx + cw / 2, catY + 12.5);
        this._addBtn(bx, catY, cw, 24, `\u5206\u7C7B:${c.name}`, () => game2.setAlmanacCat(c.id));
      });
      const filtered = KNOWLEDGE_ORDER.filter((id) => game2.almanacCat === "all" || CITY_KNOWLEDGE[id].cat === game2.almanacCat);
      if (!filtered.includes(game2.almanacCardId) && filtered.length) {
        game2.almanacCardId = filtered[0];
      }
      const gridY = catY + 30;
      const cols = filtered.length <= 7 ? Math.max(3, filtered.length) : 7;
      const tileGap = filtered.length > 24 ? 4 : 5;
      const tileW = Math.floor((mw - 28 - (cols - 1) * tileGap) / cols);
      const tileH = filtered.length > 24 ? mh < 590 ? 28 : 32 : filtered.length > 12 ? 40 : 48;
      const rows = Math.ceil(filtered.length / cols);
      filtered.forEach((facId, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const bx = mx + 14 + col * (tileW + tileGap);
        const by = gridY + row * (tileH + tileGap);
        const unlocked2 = eng.unlockedKnowledge.includes(facId);
        const selected = game2.almanacCardId === facId;
        const fac2 = FACILITY_MAP[facId];
        const st2 = BUILDING_STYLES[facId];
        roundRect(ctx, bx, by, tileW, tileH, 8);
        ctx.fillStyle = selected ? `${(st2 == null ? void 0 : st2.theme) || "#38BDF8"}44` : unlocked2 ? "rgba(30, 41, 59, 0.92)" : "rgba(15, 23, 42, 0.65)";
        ctx.fill();
        ctx.strokeStyle = selected ? "#FFFFFF" : unlocked2 ? `${(st2 == null ? void 0 : st2.theme) || "#38BDF8"}66` : "rgba(71, 85, 105, 0.4)";
        ctx.lineWidth = selected ? 1.8 : 1;
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.font = `700 ${tileH > 46 ? 15 : tileH > 38 ? 13 : 11.5}px ${FONT}`;
        ctx.fillStyle = unlocked2 ? "#FFFFFF" : "#94A3B8";
        ctx.fillText(unlocked2 ? (st2 == null ? void 0 : st2.badge) || "\u{1F3DB}" : "\u{1F512}", bx + tileW / 2, by + (tileH > 46 ? 18 : tileH > 38 ? 15 : 11.5));
        ctx.font = `700 ${tileH > 38 ? 9.5 : 8.6}px ${FONT}`;
        ctx.fillStyle = selected ? "#FFFFFF" : unlocked2 ? "#E2E8F0" : "#94A3B8";
        ctx.fillText((fac2 == null ? void 0 : fac2.short) || facId, bx + tileW / 2, by + tileH - (tileH > 38 ? 11 : 8.5), tileW - 4);
        this._addBtn(bx, by, tileW, tileH, `\u77E5\u8BC6:${(fac2 == null ? void 0 : fac2.short) || facId}`, () => game2.selectAlmanacCard(facId));
      });
      const detY = gridY + rows * (tileH + tileGap) + 8;
      const detH = my + mh - detY - 12;
      const card = CITY_KNOWLEDGE[game2.almanacCardId] || CITY_KNOWLEDGE.residential;
      const fac = FACILITY_MAP[card.id];
      const st = BUILDING_STYLES[card.id] || {};
      const unlocked = eng.unlockedKnowledge.includes(card.id);
      roundRect(ctx, mx + 14, detY, mw - 28, detH, 14);
      ctx.fillStyle = "rgba(30, 41, 59, 0.96)";
      ctx.fill();
      ctx.strokeStyle = st.theme || "#A78BFA";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      const spKey = resolveBuildingSpriteKey({ id: card.id, level: card.id === "industrial" ? 3 : 1, cleanTech: card.id === "industrial" });
      const sp = this.assets && spKey ? this.assets.getSprite(spKey) : null;
      if (sp) {
        const sc = Math.min(62 / sp.w, 66 / sp.h);
        ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h, mx + 24 + (62 - sp.w * sc) / 2, detY + 12 + (66 - sp.h * sc) / 2, sp.w * sc, sp.h * sc);
      } else {
        roundRect(ctx, mx + 24, detY + 14, 62, 62, 12);
        ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
        ctx.fill();
        ctx.strokeStyle = `${st.theme || "#38BDF8"}55`;
        ctx.lineWidth = 1;
        ctx.stroke();
        this._drawFacilityCardThumb(ctx, card.id, mx + 55, detY + 45, 52, 52, false);
      }
      const tx = mx + 98;
      ctx.textAlign = "left";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 14.5px ${FONT}`;
      ctx.fillText(`${(fac == null ? void 0 : fac.name) || card.id} \xB7 ${card.concept}`, tx, detY + 24, mw - 122);
      ctx.fillStyle = "#A78BFA";
      ctx.font = `700 10.5px ${FONT}`;
      ctx.fillText(`${card.en}  ${unlocked ? "\u2713 \u5DF2\u5EFA\u89E3\u9501" : "\u{1F4D6} \u9884\u89C8"}`, tx, detY + 44, mw - 122);
      ctx.fillStyle = "#38BDF8";
      ctx.font = `700 11px ${FONT}`;
      ctx.fillText(`\u{1F30D} \u6807\u6746\u57CE\u5E02\uFF1A${card.city}`, tx, detY + 64, mw - 122);
      ctx.fillStyle = "#E2E8F0";
      ctx.font = `500 11.5px ${FONT}`;
      const sumLines = wrapLines(ctx, card.summary, mw - 52, 3);
      sumLines.forEach((ln, i) => ctx.fillText(ln, mx + 26, detY + 90 + i * 17));
      const tipY = Math.min(detY + detH - 96, detY + 96 + sumLines.length * 17);
      roundRect(ctx, mx + 24, tipY, mw - 48, 36, 9);
      ctx.fillStyle = "rgba(6, 78, 59, 0.55)";
      ctx.fill();
      ctx.strokeStyle = "rgba(52, 211, 153, 0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#A7F3D0";
      ctx.font = `700 10.5px ${FONT}`;
      const tipLines = wrapLines(ctx, `\u{1F3AE} \u5EFA\u57CE\u7B56\u7565\uFF1A${card.ruleTip}`, mw - 64, 2);
      tipLines.forEach((ln, i) => ctx.fillText(ln, mx + 32, tipY + 12 + i * 14));
      const discY = tipY + 46;
      if (discY + 72 <= detY + detH) {
        ctx.textAlign = "left";
        ctx.fillStyle = "#CBD5E1";
        ctx.font = `700 10.5px ${FONT}`;
        ctx.fillText(`\u{1F50D} \u57CE\u89C4\u73B0\u8C61\u56FE\u9274\uFF08${scholar.discoveries}/${scholar.totalDiscoveries} \u5DF2\u5728\u57CE\u4E2D\u89E6\u53D1\uFF09`, mx + 24, discY + 7);
        const dCols = URBAN_DISCOVERIES.length > 8 ? 5 : 4;
        const dw = Math.floor((mw - 48 - (dCols - 1) * 5) / dCols);
        URBAN_DISCOVERIES.forEach((d, i) => {
          const col = i % dCols;
          const row = Math.floor(i / dCols);
          const dx = mx + 24 + col * (dw + 5);
          const dy = discY + 19 + row * 28;
          const hit = eng.discoveries.includes(d.id);
          roundRect(ctx, dx, dy, dw, 23, 8);
          ctx.fillStyle = hit ? `${d.color}36` : "rgba(15, 23, 42, 0.72)";
          ctx.fill();
          ctx.strokeStyle = hit ? d.color : "rgba(148, 163, 184, 0.35)";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = hit ? "#FFFFFF" : "#94A3B8";
          ctx.font = `700 8.5px ${FONT}`;
          ctx.fillText(hit ? `\u2713 ${d.short}` : d.short, dx + dw / 2, dy + 12, dw - 8);
        });
      }
    }
    _renderAlmanacQuiz(ctx, game2, mx, topY, mw, availH) {
      const eng = game2.engine;
      const quiz = KNOWLEDGE_QUIZZES[game2.quizIndex % KNOWLEDGE_QUIZZES.length];
      const solved = eng.solvedQuizzes.includes(quiz.id);
      const fb = game2.quizFeedback;
      roundRect(ctx, mx + 14, topY, mw - 28, availH, 14);
      ctx.fillStyle = "rgba(30, 41, 59, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "rgba(167, 139, 250, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#C4B5FD";
      ctx.font = `800 12px ${FONT}`;
      ctx.fillText(
        `\u57CE\u5E02\u89C4\u5212\u77E5\u8BC6\u5C0F\u8003 \xB7 \u7B2C ${game2.quizIndex % KNOWLEDGE_QUIZZES.length + 1}/${KNOWLEDGE_QUIZZES.length} \u9898  ${solved ? "\u2713 \u5DF2\u83B7 $200 \u5956\u5B66\u91D1" : "\u{1F381} \u9996\u6B21\u7B54\u5BF9\u5956\u52B1 +$200"}`,
        mx + 26,
        topY + 24
      );
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 14.5px ${FONT}`;
      const qLines = wrapLines(ctx, quiz.q, mw - 52, 3);
      qLines.forEach((ln, i) => ctx.fillText(ln, mx + 26, topY + 54 + i * 22));
      const optStart = topY + 58 + qLines.length * 22 + 16;
      const letters = ["A", "B", "C"];
      quiz.options.forEach((opt, idx) => {
        const oy = optStart + idx * 58;
        let fill = "rgba(15, 23, 42, 0.85)";
        let stroke = "rgba(148, 163, 184, 0.35)";
        if (fb) {
          if (idx === quiz.answer) {
            fill = "rgba(6, 95, 70, 0.9)";
            stroke = "#4ADE80";
          } else if (idx === fb.chosen && !fb.correct) {
            fill = "rgba(153, 27, 27, 0.88)";
            stroke = "#F87171";
          }
        }
        roundRect(ctx, mx + 24, oy, mw - 48, 48, 12);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.textAlign = "left";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `700 12.5px ${FONT}`;
        ctx.fillText(`${letters[idx]}. ${opt}`, mx + 36, oy + 24.5, mw - 72);
        if (!fb) {
          this._addBtn(mx + 24, oy, mw - 48, 48, `\u9009\u9879:${letters[idx]}`, () => game2.submitQuizAnswer(idx));
        }
      });
      if (fb) {
        const fy = optStart + 186;
        roundRect(ctx, mx + 24, fy, mw - 48, 86, 12);
        ctx.fillStyle = fb.correct ? "rgba(6, 78, 59, 0.65)" : "rgba(120, 53, 15, 0.65)";
        ctx.fill();
        ctx.strokeStyle = fb.correct ? "#34D399" : "#FBBF24";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.textAlign = "left";
        ctx.fillStyle = fb.correct ? "#86EFAC" : "#FDE047";
        ctx.font = `800 13px ${FONT}`;
        ctx.fillText(
          fb.correct ? fb.reward > 0 ? `\u{1F389} \u56DE\u7B54\u6B63\u786E\uFF01\u8363\u83B7 +$${fb.reward} \u57CE\u89C4\u5956\u5B66\u91D1` : "\u{1F389} \u56DE\u7B54\u6B63\u786E\uFF01\u6E29\u6545\u77E5\u65B0" : "\u{1F4A1} \u518D\u63A5\u518D\u5389\uFF01\u6765\u770B\u770B\u57CE\u89C4\u89E3\u6790\uFF1A",
          mx + 34,
          fy + 20
        );
        ctx.fillStyle = "#F1F5F9";
        ctx.font = `500 11.5px ${FONT}`;
        const exLines = wrapLines(ctx, fb.explain, mw - 68, 3);
        exLines.forEach((ln, i) => ctx.fillText(ln, mx + 34, fy + 42 + i * 16));
        const ny = Math.min(topY + availH - 48, fy + 98);
        roundRect(ctx, mx + 24, ny, mw - 48, 38, 11);
        ctx.fillStyle = "#0284C7";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 13.5px ${FONT}`;
        ctx.fillText("\u6311\u6218\u4E0B\u4E00\u9898 \u2192", this.W / 2, ny + 19.5);
        this._addBtn(mx + 24, ny, mw - 48, 38, "\u4E0B\u4E00\u9898", () => game2.nextQuiz());
      } else {
        const footBoxY = Math.min(topY + availH - 102, optStart + 186);
        roundRect(ctx, mx + 24, footBoxY, mw - 48, 92, 12);
        ctx.fillStyle = "rgba(15, 23, 42, 0.76)";
        ctx.fill();
        ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.textAlign = "left";
        ctx.fillStyle = "#94A3B8";
        ctx.font = `700 11px ${FONT}`;
        const earned = eng.solvedQuizzes.length * 200;
        ctx.fillText(`\u{1F3C6} \u7D2F\u8BA1\u57CE\u89C4\u5956\u5B66\u91D1\uFF1A$${earned.toLocaleString()} / $${(KNOWLEDGE_QUIZZES.length * 200).toLocaleString()}`, mx + 36, footBoxY + 19);
        KNOWLEDGE_QUIZZES.forEach((qItem, qi) => {
          const dx = mx + 44 + qi * Math.min(36, Math.floor((mw - 96) / KNOWLEDGE_QUIZZES.length));
          const dy = footBoxY + 43;
          const isDone = eng.solvedQuizzes.includes(qItem.id);
          const isCur = qi === game2.quizIndex % KNOWLEDGE_QUIZZES.length;
          ctx.fillStyle = isDone ? "#22C55E" : isCur ? "#A78BFA" : "rgba(71, 85, 105, 0.6)";
          ctx.beginPath();
          ctx.arc(dx, dy, isCur ? 6 : 4.5, 0, Math.PI * 2);
          ctx.fill();
          if (isCur) {
            ctx.strokeStyle = "#FFFFFF";
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        });
        const skipY = footBoxY + 59;
        roundRect(ctx, mx + 36, skipY, mw - 72, 26, 8);
        ctx.fillStyle = "rgba(51, 65, 85, 0.9)";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#E2E8F0";
        ctx.font = `700 11.5px ${FONT}`;
        ctx.fillText("\u5148\u770B\u4E0B\u4E00\u9898 \u2192", this.W / 2, skipY + 13.5);
        this._addBtn(mx + 36, skipY, mw - 72, 26, "\u4E0B\u4E00\u9898", () => game2.nextQuiz());
      }
    }
    _renderMenuModal(ctx, game2, H) {
      const W = this.W;
      ctx.fillStyle = "rgba(2, 6, 23, 0.72)";
      ctx.fillRect(0, 0, W, H);
      const mw = Math.min(420, W - 32);
      const mh = Math.min(568, H - 24);
      const mx = (W - mw) / 2;
      const my = (H - mh) / 2;
      roundRect(ctx, mx, my, mw, mh, 18);
      ctx.fillStyle = "#0F172A";
      ctx.fill();
      ctx.strokeStyle = "rgba(125,211,252,0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 18px ${FONT}`;
      ctx.fillText("\u5E02\u957F\u529E\u516C\u5BA4\u83DC\u5355", W / 2, my + 26);
      this._drawCloseBtn(ctx, mx + mw - 44, my + 10, () => game2.closeOverlay());
      const eng = game2.engine;
      const curOv = OVERLAY_MODES.find((o) => o.id === game2.overlayMode) || OVERLAY_MODES[0];
      const halfW = (mw - 52) / 2;
      const toggles = [
        { x: mx + 20, y: my + 50, label: game2.isLandscape ? "\u{1F4F1} \u5207\u6362\u7AD6\u5C4F\u6A21\u5F0F" : "\u{1F5A5} \u5207\u6362\u6A2A\u5C4F\u5BBD\u5C4F", id: "\u5207\u6362\u6A2A\u7AD6\u5C4F", col: "#0E7490", fn: () => {
          game2.closeOverlay();
          game2.toggleViewMode();
        } },
        { x: mx + 32 + halfW, y: my + 50, label: "\u{1F5FA} \u4E00\u952E\u5168\u89C8\u57CE\u5E02", id: "\u5168\u89C8", col: "#0284C7", fn: () => {
          game2.closeOverlay();
          game2.fitCity();
        } },
        { x: mx + 20, y: my + 94, label: `\u{1F5FA} \u89C6\u56FE\uFF1A${curOv.name}`, id: "\u5207\u6362\u89C6\u56FE", col: "#334155", fn: () => game2.cycleOverlay() },
        { x: mx + 32 + halfW, y: my + 94, label: `\u2600 \u663C\u591C\uFF1A${eng.lightingMode === "day" ? "\u6674\u65E5" : eng.lightingMode === "dusk" ? "\u66AE\u5149" : "\u81EA\u52A8"}`, id: "\u5207\u6362\u663C\u591C", col: "#334155", fn: () => game2.cycleLighting() },
        { x: mx + 20, y: my + 138, label: `\u23E9 \u901F\u5EA6\uFF1A${eng.speed === 0 ? "\u6682\u505C" : eng.speed + "\xD7"}`, id: "\u5207\u6362\u901F\u5EA6", col: "#334155", fn: () => game2.cycleSpeed() },
        { x: mx + 32 + halfW, y: my + 138, label: game2.save.soundOn ? "\u{1F50A} \u97F3\u6548\uFF1A\u5F00" : "\u{1F507} \u97F3\u6548\uFF1A\u5173", id: "\u5207\u6362\u97F3\u6548", col: "#334155", fn: () => game2.toggleSound() }
      ];
      for (const tg of toggles) {
        roundRect(ctx, tg.x, tg.y, halfW, 36, 9);
        ctx.fillStyle = tg.col;
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 12px ${FONT}`;
        ctx.fillText(tg.label, tg.x + halfW / 2, tg.y + 18.5);
        this._addBtn(tg.x, tg.y, halfW, 36, tg.id, tg.fn);
      }
      const st = eng.stats;
      const items = [
        { label: `\u{1F5FA} \u9886\u571F\u6269\u5EFA \xB7 \u7248\u56FE ${st.unlockedSectors}/${st.totalSectors} \u533A (48\xD748)`, btnLabel: "\u9886\u571F\u6269\u5EFA", col: "#059669", fn: () => game2.openExpandMode() },
        { label: "\u{1F4D6} \u5E02\u957F\u6CD5\u5178 \xB7 \u5B8C\u6574\u89C4\u5219\u4E0E\u4E94\u7EF4\u4F53\u68C0", btnLabel: "\u{1F4D6} \u5E02\u957F\u6CD5\u5178 \xB7 \u5B8C\u6574\u89C4\u5219\u4E0E\u4E94\u7EF4\u4F53\u68C0", col: "#0284C7", fn: () => game2.openRules("core") },
        { label: "\u{1F393} \u57CE\u5E02\u89C4\u5212\u767E\u79D1 \xB7 35 \u77E5\u8BC6\u5361\u4E0E\u95EE\u7B54", btnLabel: "\u{1F393} \u57CE\u5E02\u89C4\u5212\u767E\u79D1 \xB7 35 \u77E5\u8BC6\u5361\u4E0E\u95EE\u7B54", col: "#7C3AED", fn: () => game2.openAlmanac(null, "cards") },
        { label: "\u{1F3DB} \u5E02\u653F\u8D22\u653F\u3001\u7A0E\u7387\u4E0E\u6CD5\u4EE4", btnLabel: "\u{1F3DB} \u5E02\u653F\u8D22\u653F\u3001\u7A0E\u7387\u4E0E\u6CD5\u4EE4", col: "#0F766E", fn: () => game2.openOverlay("policy") },
        { label: "\u{1F4CB} \u5E02\u957F\u664B\u5347\u4E0E\u5EFA\u8BBE\u76EE\u6807", btnLabel: "\u{1F4CB} \u5E02\u957F\u664B\u5347\u4E0E\u5EFA\u8BBE\u76EE\u6807", col: "#10B981", fn: () => game2.openOverlay("quests") },
        { label: "\u{1F306} \u89C2\u6469 Lv.36 \u793A\u8303\u5927\u90FD\u5E02", btnLabel: "\u{1F306} \u89C2\u6469 Lv.36 \u793A\u8303\u5927\u90FD\u5E02", col: "#0EA5E9", fn: () => game2.promptShowcaseVisit() },
        { label: "\u{1F9ED} \u91CD\u6E29\u65B0\u624B\u5F15\u5BFC\uFF08\u7B2C 01 \u7AE0\uFF09", btnLabel: "\u{1F9ED} \u91CD\u6E29\u65B0\u624B\u5F15\u5BFC\uFF08\u7B2C 01 \u7AE0\uFF09", col: "#6366F1", fn: () => game2.restartGuideline() },
        { label: "\u{1F5FA} \u5207\u6362\u5730\u5F62 / \u65B0\u5EFA\u57CE\u5E02", btnLabel: "\u{1F5FA} \u5207\u6362\u5730\u5F62 / \u65B0\u5EFA\u57CE\u5E02", col: "#D97706", fn: () => game2.goHome() }
      ];
      const listTop = my + 184;
      const rowH = Math.min(46, Math.floor((my + mh - listTop - 12) / items.length));
      items.forEach((it, idx) => {
        const y = listTop + idx * rowH;
        roundRect(ctx, mx + 20, y, mw - 40, rowH - 6, 10);
        ctx.fillStyle = it.col;
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 12.5px ${FONT}`;
        ctx.fillText(it.label, W / 2, y + (rowH - 6) / 2);
        this._addBtn(mx + 20, y, mw - 40, rowH - 6, it.btnLabel, it.fn);
      });
    }
    _renderHome(ctx, game2, H) {
      const W = this.W;
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#0B2F52");
      bg.addColorStop(0.5, "#17628C");
      bg.addColorStop(1, "#0A2540");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 ${this.isLandscape ? 30 : 28}px ${FONT}`;
      ctx.fillText("\u7406\u60F3\u4E4B\u57CE \xB7 POCKET MAYOR", W / 2, this.isLandscape ? 58 : 86);
      ctx.fillStyle = "#BAE6FD";
      ctx.font = `600 13px ${FONT}`;
      ctx.fillText("48\xD748 \u5B8F\u5927\u5730\u5F62 \xB7 \u8DE8\u6CB3\u94C1\u8DEF\u4E0E\u5730\u4E0A\u5730\u94C1 \xB7 \u9009\u62E9\u6D77\u6EE8\u6216\u6CB3\u8C37\u5F00\u542F\u5927\u90FD\u4F1A", W / 2, this.isLandscape ? 92 : 122);
      if (this.isLandscape) {
        const gap = 16;
        const cw = Math.min(280, Math.floor((W - 80 - gap * 2) / 3));
        const totalW = cw * 3 + gap * 2;
        const startX = (W - totalW) / 2;
        const cardY = 132;
        const cardH = Math.min(290, H - 260);
        MAPS.forEach((m, idx) => {
          const x = startX + idx * (cw + gap);
          const sel = game2.save.selectedMap === m.id;
          roundRect(ctx, x, cardY, cw, cardH, 16);
          ctx.fillStyle = sel ? "rgba(14, 165, 233, 0.34)" : "rgba(15, 23, 42, 0.78)";
          ctx.fill();
          ctx.strokeStyle = sel ? "#7DD3FC" : "rgba(148,163,184,0.34)";
          ctx.lineWidth = sel ? 2.4 : 1.2;
          ctx.stroke();
          ctx.textAlign = "left";
          ctx.fillStyle = m.color;
          ctx.font = `800 11px ${FONT}`;
          ctx.fillText(m.en, x + 18, cardY + 26);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = `900 20px ${FONT}`;
          ctx.fillText(m.name, x + 18, cardY + 54);
          ctx.fillStyle = "#CBD5E1";
          ctx.font = `500 12px ${FONT}`;
          const lines = wrapLines(ctx, m.desc, cw - 36, 5);
          lines.forEach((ln, li) => ctx.fillText(ln, x + 18, cardY + 92 + li * 20));
          ctx.fillStyle = "#4ADE80";
          ctx.font = `800 12px ${FONT}`;
          ctx.fillText(`\u542F\u52A8\u8D44\u91D1 $${m.startCash.toLocaleString()} \xB7 48\xD748 (36\u533A)`, x + 18, cardY + cardH - 26);
          this._addBtn(x, cardY, cw, cardH, `\u5730\u56FE:${m.name}`, () => game2.selectMap(m.id));
        });
        const btnY2 = H - 96;
        const bw = 220;
        const hasSave = !!game2.save.activeCity;
        const bx1 = hasSave ? W / 2 - bw - 12 : W / 2 - bw / 2;
        roundRect(ctx, bx1, btnY2, bw, 48, 24);
        ctx.fillStyle = "#10B981";
        ctx.fill();
        ctx.textAlign = "center";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `900 16px ${FONT}`;
        ctx.fillText("\u5F00\u59CB\u5EFA\u57CE", bx1 + bw / 2, btnY2 + 24);
        this._addBtn(bx1, btnY2, bw, 48, "\u5F00\u59CB\u5EFA\u57CE", () => game2.startNewCity(game2.save.selectedMap));
        if (hasSave) {
          const bx2 = W / 2 + 12;
          roundRect(ctx, bx2, btnY2, bw, 48, 24);
          ctx.fillStyle = "#0284C7";
          ctx.fill();
          ctx.fillStyle = "#FFFFFF";
          ctx.font = `800 15px ${FONT}`;
          ctx.fillText("\u7EE7\u7EED\u5EFA\u8BBE", bx2 + bw / 2, btnY2 + 24);
          this._addBtn(bx2, btnY2, bw, 48, "\u7EE7\u7EED\u5EFA\u8BBE", () => game2.continueSavedCity());
        }
        return;
      }
      MAPS.forEach((m, idx) => {
        const y = 176 + idx * 124;
        const sel = game2.save.selectedMap === m.id;
        roundRect(ctx, 28, y, W - 56, 108, 16);
        ctx.fillStyle = sel ? "rgba(14, 165, 233, 0.32)" : "rgba(15, 23, 42, 0.72)";
        ctx.fill();
        ctx.strokeStyle = sel ? "#7DD3FC" : "rgba(148,163,184,0.32)";
        ctx.lineWidth = sel ? 2.2 : 1.2;
        ctx.stroke();
        ctx.textAlign = "left";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 18px ${FONT}`;
        ctx.fillText(m.name, 48, y + 32);
        ctx.fillStyle = "#CBD5E1";
        ctx.font = `600 12px ${FONT}`;
        const lines = wrapLines(ctx, m.desc, W - 96, 2);
        lines.forEach((ln, li) => ctx.fillText(ln, 48, y + 64 + li * 20));
        this._addBtn(28, y, W - 56, 108, `\u5730\u56FE:${m.name}`, () => game2.selectMap(m.id));
      });
      const btnY = H - 150;
      roundRect(ctx, 44, btnY, W - 88, 52, 26);
      ctx.fillStyle = "#10B981";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `900 17px ${FONT}`;
      ctx.fillText("\u5F00\u59CB\u5EFA\u57CE", W / 2, btnY + 26);
      this._addBtn(44, btnY, W - 88, 52, "\u5F00\u59CB\u5EFA\u57CE", () => game2.startNewCity(game2.save.selectedMap));
      if (game2.save.activeCity) {
        roundRect(ctx, 44, btnY + 66, W - 88, 48, 24);
        ctx.fillStyle = "#0284C7";
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 15px ${FONT}`;
        ctx.fillText("\u7EE7\u7EED\u5EFA\u8BBE", W / 2, btnY + 90);
        this._addBtn(44, btnY + 66, W - 88, 48, "\u7EE7\u7EED\u5EFA\u8BBE", () => game2.continueSavedCity());
      }
    }
    _drawCloseBtn(ctx, x, y, onClick) {
      ctx.save();
      roundRect(ctx, x, y, 30, 30, 15);
      ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `800 15px ${FONT}`;
      ctx.fillText("\u2715", x + 15, y + 16);
      ctx.restore();
      this._addBtn(x, y, 30, 30, "\u5173\u95ED", onClick);
    }
  };

  // src/game.js
  function clamp2(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }
  var PANEL_FACILITIES = {
    road: ["road", "avenue", "highway"],
    transit: ["bus_stop", "metro_track", "metro_station", "rail_track", "rail_hub"],
    zones: ["residential", "villa", "commercial", "industrial"],
    power: ["wind_turbine", "substation", "power_plant", "solar_plant", "fusion_dome"],
    water: ["water_tower", "water_pump", "water_plant"],
    services: ["fire_station", "police_station", "school", "hospital", "university"],
    leisure: ["park", "plaza", "water_park", "sports_arena", "stadium"],
    landmarks: ["aquarium", "grand_hotel", "central_park", "tower"]
  };
  var Game = class {
    constructor(platform2) {
      this.platform = platform2;
      this.W = LOGICAL_W;
      this.H = 844;
      this.isLandscape = false;
      this.viewMode = "auto";
      this.ctx = null;
      this.bw = 480;
      this.bh = 844;
      this.save = this._loadSave();
      this.sound = new SoundEngine(platform2);
      this.sound.setEnabled(this.save.soundOn);
      this.assets = new AssetStore(platform2);
      this.assets.loadAll();
      this.screen = "playing";
      this.overlay = null;
      this.rulesTab = "core";
      this.almanacTab = "cards";
      this.almanacCat = "all";
      this.almanacCardId = "residential";
      this.quizIndex = 0;
      this.quizFeedback = null;
      this.infoPanelOpen = false;
      this.minimapVisible = true;
      this.networkToolMode = "straight";
      this.networkElevation = 0;
      this._fitMacroToggle = false;
      this.engine = null;
      this.showcaseEngine = null;
      this.visitingShowcase = false;
      this.guideline = new GuidelineController();
      this.vfx = new VFXSystem();
      this.renderer = new Renderer(this.assets);
      this.buildPanel = null;
      this.trayOffset = 0;
      this.tool = "inspect";
      this.activeCategory = "roads";
      this.selectedFacility = "road";
      this.overlayMode = "normal";
      this.selectedTile = null;
      this.selectedExpansion = null;
      this.hoverTile = null;
      this.pendingPlacement = null;
      this.pendingRoad = null;
      this.displayCash = 0;
      this.displayPop = 0;
      this.displayBills = 50;
      this.camera = { panX: 0, panY: 0, zoom: DEFAULT_ZOOM };
      this._camVel = { x: 0, y: 0 };
      this._ptr = {
        down: false,
        onButton: false,
        cardDragFac: null,
        startX: 0,
        startY: 0,
        lastX: 0,
        lastY: 0,
        panning: false,
        draggingRoad: false,
        draggingMinimap: false,
        repositioningPending: false,
        traySwiping: false,
        curveHoriz: true
      };
      this.lastTime = 0;
      this.running = false;
      this._saveTimer = 0;
      this.resize();
      this._bootstrapInitialSession();
    }
    _bootstrapInitialSession() {
      if (this.save.activeCity) {
        this.engine = new CityEngine({ savedCity: this.save.activeCity });
        this.screen = "playing";
        this.displayCash = this.engine.cash;
        this.displayPop = this.engine.stats.population;
        this.displayBills = this.engine.cityBills || 50;
        this.resetCamera();
        if (this.engine.tutorialDone || this.engine.totalBuilt >= 6) {
          this.guideline.stop(this.engine, true);
        } else {
          this.guideline.start(this.engine, { skipIntro: true });
        }
      } else {
        this.engine = new CityEngine({ mapId: this.save.selectedMap || "sunny_bay" });
        this.screen = "playing";
        this.displayCash = this.engine.cash;
        this.displayPop = this.engine.stats.population;
        this.displayBills = this.engine.cityBills || 50;
        this.resetCamera();
        this.guideline.start(this.engine, { skipIntro: false });
      }
    }
    get activeEngine() {
      return this.visitingShowcase && this.showcaseEngine ? this.showcaseEngine : this.engine;
    }
    get buttons() {
      return this.renderer.buttons;
    }
    isRoadDrawingTool() {
      const def = FACILITY_MAP[this.selectedFacility];
      return (this.buildPanel === "road" || this.buildPanel === "transit") && !!(def && (def.isRoad || def.isTrack));
    }
    // 全屏蓝图模式：进入住宅/水电/服务/公园/地标或站点建造抽屉时自动切换清爽冷蓝规划视图
    getActiveBlueprintMode() {
      var _a;
      if (this.visitingShowcase) return "normal";
      if (this.overlayMode !== "normal") return this.overlayMode;
      if (this.buildPanel === "power") return "power";
      if (this.buildPanel === "water") return "water";
      if (this.buildPanel === "transit") {
        const def = FACILITY_MAP[this.selectedFacility];
        if ((def == null ? void 0 : def.isTrack) && this.networkElevation < 0) return "underground";
        return (def == null ? void 0 : def.isTrack) ? "transit" : "zone";
      }
      if (this.buildPanel === "road" && !((_a = FACILITY_MAP[this.selectedFacility]) == null ? void 0 : _a.isRoad)) return "zone";
      if (this.buildPanel === "zones" || this.buildPanel === "services" || this.buildPanel === "leisure" || this.buildPanel === "landmarks") {
        return "zone";
      }
      if (this.pendingPlacement) {
        const def = FACILITY_MAP[this.pendingPlacement.facilityId];
        if (def) {
          if (def.powerGen) return "power";
          if (def.waterGen) return "water";
          return "zone";
        }
      }
      return "normal";
    }
    // 蓝图建造时的临路校验（绿盒=可建，红盒=阻挡或未紧邻道路）
    checkBlueprintPlacement(x, y, facilityId) {
      if (!this.engine) return { ok: false, reason: "\u5F15\u64CE\u672A\u5C31\u7EEA" };
      const base = this.engine.canBuild(x, y, facilityId, { elevation: this.networkElevation });
      if (!base.ok) return base;
      const def = FACILITY_MAP[facilityId];
      if (def && def.needsRoad && !this.engine.isAdjacentToRoad(x, y)) {
        return { ok: false, reason: "\u9700\u6CBF\u9053\u8DEF\u5EFA\u9020" };
      }
      return base;
    }
    _loadSave() {
      try {
        const raw = this.platform.loadSave();
        if (raw) return normalizeSave(JSON.parse(raw));
      } catch (e) {
      }
      return createDefaultSave();
    }
    persistSave() {
      if (this.engine) {
        this.save.activeCity = this.engine.exportState();
        this.save.tutorialDone = !!this.engine.tutorialDone;
        this.save.bestPop = Math.max(this.save.bestPop || 0, this.engine.stats.population);
        this.save.bestTier = Math.max(this.save.bestTier || 1, this.engine.mayorTier);
        this.save.bestCash = Math.max(this.save.bestCash || 0, Math.round(this.engine.cash));
        this.save.totalBuilt = Math.max(this.save.totalBuilt || 0, this.engine.totalBuilt);
      }
      try {
        this.platform.saveSave(this.save);
      } catch (e) {
      }
    }
    resize() {
      const info = this.platform.prepare();
      this.ctx = info.ctx;
      this.W = Math.max(480, info.W || LOGICAL_W);
      this.H = Math.max(460, info.H || 844);
      this.isLandscape = typeof info.isLandscape === "boolean" ? info.isLandscape : this.W > this.H * 1.05;
      this.bw = info.bw || Math.round(this.W);
      this.bh = info.bh || Math.round(this.H);
      this.renderer.setViewportSize(this.W, this.H, this.isLandscape);
    }
    toggleViewMode() {
      this.sound.playClick();
      const next = this.isLandscape ? "portrait" : "landscape";
      this.viewMode = next;
      if (this.platform && typeof this.platform.setViewMode === "function") {
        this.platform.setViewMode(next);
      }
      this.resize();
      this._clampCamera();
    }
    toggleInfoPanel() {
      this.sound.playClick();
      this.infoPanelOpen = !this.infoPanelOpen;
    }
    toggleMinimap() {
      this.sound.playClick();
      this.minimapVisible = !this.minimapVisible;
    }
    setOverlayMode(modeId) {
      this.sound.playClick();
      if (OVERLAY_MODES.some((o) => o.id === modeId)) {
        this.overlayMode = modeId;
      }
    }
    setSpeed(spd) {
      this.sound.playClick();
      const eng = this.activeEngine;
      if (eng) eng.setSpeed(spd);
    }
    setNetworkToolMode(mode) {
      if (mode !== "straight" && mode !== "curve") return;
      this.sound.playClick();
      this.networkToolMode = mode;
      if (this.pendingRoad) {
        const cells = this._computeRoadCorridor(this.pendingRoad.start, this.pendingRoad.end);
        this.pendingRoad.cells = cells;
      }
    }
    setNetworkElevation(elev) {
      const next = elev > 0 ? 10 : elev < 0 ? -10 : 0;
      if (next !== this.networkElevation) {
        this.sound.playClick();
        this.networkElevation = next;
      }
    }
    adjustElevation(delta) {
      const seq = [-10, 0, 10];
      const idx = seq.indexOf(this.networkElevation);
      const nextIdx = clamp2((idx < 0 ? 1 : idx) + (delta > 0 ? 1 : -1), 0, seq.length - 1);
      this.setNetworkElevation(seq[nextIdx]);
    }
    // ============ 城市切换、地图选择与 Lv.36 示范大都会观摩 ============
    selectMap(mapId) {
      this.sound.playClick();
      this.save.selectedMap = mapId;
      this.persistSave();
    }
    toggleSound() {
      this.save.soundOn = !this.save.soundOn;
      this.sound.setEnabled(this.save.soundOn);
      if (this.save.soundOn) this.sound.playClick();
      this.persistSave();
    }
    startNewCity(mapId) {
      this.sound.unlock();
      this.sound.playFanfare();
      this.overlay = null;
      this.visitingShowcase = false;
      this.showcaseEngine = null;
      this.screen = "playing";
      this.engine = new CityEngine({ mapId: mapId || this.save.selectedMap });
      this.vfx.reset();
      this.buildPanel = null;
      this.tool = "inspect";
      this.activeCategory = "roads";
      this.selectedFacility = "road";
      this.overlayMode = "normal";
      this.selectedTile = null;
      this.selectedExpansion = null;
      this.hoverTile = null;
      this.pendingPlacement = null;
      this.pendingRoad = null;
      this.displayCash = this.engine.cash;
      this.displayPop = this.engine.stats.population;
      this.displayBills = this.engine.cityBills || 50;
      this.resetCamera();
      this.guideline.start(this.engine, { skipIntro: false });
      this.persistSave();
    }
    continueSavedCity() {
      if (!this.save.activeCity) {
        this.startNewCity(this.save.selectedMap);
        return;
      }
      this.sound.unlock();
      this.sound.playClick();
      this.overlay = null;
      this.visitingShowcase = false;
      this.showcaseEngine = null;
      this.screen = "playing";
      this.engine = new CityEngine({ savedCity: this.save.activeCity });
      this.vfx.reset();
      this.buildPanel = null;
      this.tool = "inspect";
      this.overlayMode = "normal";
      this.selectedTile = null;
      this.selectedExpansion = null;
      this.hoverTile = null;
      this.pendingPlacement = null;
      this.pendingRoad = null;
      this.displayCash = this.engine.cash;
      this.displayPop = this.engine.stats.population;
      this.displayBills = this.engine.cityBills || 50;
      this.resetCamera();
      if (this.engine.tutorialDone || this.engine.totalBuilt >= 6) {
        this.guideline.stop(this.engine, true);
      } else {
        this.guideline.start(this.engine, { skipIntro: true });
      }
    }
    goHome() {
      this.sound.playClick();
      this.visitingShowcase = false;
      this.showcaseEngine = null;
      this.pendingPlacement = null;
      this.pendingRoad = null;
      this.selectedExpansion = null;
      this.buildPanel = null;
      this.persistSave();
      this.overlay = null;
      this.screen = "home";
    }
    promptShowcaseVisit() {
      this.sound.playClick();
      this.closeBuildPanel(true);
      this.overlay = "visit_confirm";
    }
    enterShowcase(instant = false) {
      this.sound.playPortal();
      this.overlay = null;
      this.closeBuildPanel(true);
      this.selectedTile = null;
      this.selectedExpansion = null;
      const apply = () => {
        const mapId = this.engine ? this.engine.mapId : this.save.selectedMap;
        this.showcaseEngine = createShowcaseCity(mapId);
        this.visitingShowcase = true;
        this.screen = "playing";
        this.panToTile(CORE_OFFSET + 9, CORE_OFFSET + 8, { targetZoom: this.isLandscape ? 0.68 : 0.62 });
        this.displayCash = this.showcaseEngine.cash;
        this.displayPop = this.showcaseEngine.stats.population;
        this.displayBills = this.showcaseEngine.cityBills || 56;
      };
      if (instant) apply();
      else this.vfx.startPortal(apply);
    }
    exitShowcase(instant = false) {
      if (!this.visitingShowcase) return;
      this.sound.playPortal();
      const apply = () => {
        this.visitingShowcase = false;
        this.showcaseEngine = null;
        if (this.engine) {
          this.guideline.markShowcaseVisited(this.engine);
          this._flushEngineEvents();
          this.resetCamera();
          this.displayCash = this.engine.cash;
          this.displayPop = this.engine.stats.population;
          this.displayBills = this.engine.cityBills || 50;
          this.persistSave();
        } else {
          this.screen = "home";
        }
      };
      if (instant) apply();
      else this.vfx.startPortal(apply);
    }
    // ============ 新手引导动作与任务领奖 ============
    skipGuideline() {
      this.sound.playClick();
      this.guideline.stop(this.engine, true);
      this.closeBuildPanel(true);
      this.persistSave();
    }
    restartGuideline() {
      this.sound.playClick();
      this.overlay = null;
      this.closeBuildPanel(true);
      if (this.engine) {
        this.guideline.start(this.engine, { skipIntro: false });
        this.resetCamera();
      }
    }
    claimGuidelineReward() {
      if (!this.engine) return;
      const st = this.guideline.currentStep;
      if (!st) return;
      if (st.id === "visit") {
        this.promptShowcaseVisit();
        return;
      }
      const res = st.id === "finale" ? this.guideline.claimReward(this.engine) : this.guideline.claimStepReward(this.engine);
      if (res.ok) {
        this.sound.playFanfare();
        this._flushEngineEvents();
        this.persistSave();
      }
    }
    focusGuidelineAction() {
      const st = this.guideline.currentStep;
      if (!st || !this.engine) return;
      this.sound.playClick();
      if (this.guideline.readyToClaim || st.id === "finale") {
        this.claimGuidelineReward();
        return;
      }
      if (st.id === "visit") {
        this.promptShowcaseVisit();
        return;
      }
      if (st.panel) {
        this.openBuildPanel(st.panel, st.facility);
      }
    }
    _syncGuidelineAfterMutation() {
      if (!this.guideline.active || !this.engine) return;
      const beforeId = this.guideline.currentStep ? this.guideline.currentStep.id : null;
      const res = this.guideline.syncProgress(this.engine, { autoAdvance: false });
      if (res && res.advanced) {
        this.sound.playStepComplete();
        if (beforeId === "road") {
          this.closeBuildPanel(true);
        }
      } else if (res && res.readyToClaim) {
        this.sound.playStepComplete();
        this.closeBuildPanel(true);
      }
    }
    // ============ 右下角按钮 -> 道路模式 / 蓝图抽屉 / 基础资源弹层 ============
    openOverlay(name) {
      this.sound.playClick();
      this.closeBuildPanel(true);
      this.selectedExpansion = null;
      this.overlay = name;
    }
    openRules(tab = "core") {
      this.sound.playClick();
      this.closeBuildPanel(true);
      this.selectedExpansion = null;
      this.rulesTab = tab;
      this.overlay = "rules";
    }
    setRulesTab(tab) {
      this.sound.playClick();
      this.rulesTab = tab;
    }
    openAlmanac(cardId = null, tab = "cards") {
      this.sound.playClick();
      this.closeBuildPanel(true);
      this.selectedExpansion = null;
      this.almanacTab = tab;
      this.quizFeedback = null;
      if (cardId) {
        this.almanacCardId = cardId;
        if (this.engine) this.engine.unlockKnowledge(cardId);
      }
      this.overlay = "almanac";
    }
    setAlmanacTab(tab) {
      this.sound.playClick();
      this.almanacTab = tab;
      this.quizFeedback = null;
      if (tab === "quiz" && this.engine) {
        const unsolvedIdx = KNOWLEDGE_QUIZZES.findIndex((q) => !this.engine.solvedQuizzes.includes(q.id));
        if (unsolvedIdx >= 0) this.quizIndex = unsolvedIdx;
      }
    }
    setAlmanacCat(cat) {
      this.sound.playClick();
      this.almanacCat = cat;
    }
    selectAlmanacCard(cardId) {
      this.sound.playClick();
      this.almanacCardId = cardId;
    }
    submitQuizAnswer(optionIdx) {
      if (!this.engine) return;
      const quiz = KNOWLEDGE_QUIZZES[this.quizIndex % KNOWLEDGE_QUIZZES.length];
      if (!quiz) return;
      const res = this.engine.answerQuiz(quiz.id, optionIdx);
      this.quizFeedback = {
        correct: res.correct,
        chosen: optionIdx,
        answer: quiz.answer,
        explain: res.explain,
        reward: res.reward || 0,
        alreadySolved: !!res.alreadySolved
      };
      if (res.correct) {
        this.sound.playDiscovery();
        this._flushEngineEvents();
        this.persistSave();
      } else {
        this.sound.playError();
      }
    }
    nextQuiz() {
      this.sound.playClick();
      this.quizFeedback = null;
      this.quizIndex = (this.quizIndex + 1) % KNOWLEDGE_QUIZZES.length;
    }
    openKnowledgeForSelected() {
      if (!this.selectedTile || !this.engine) return;
      const tile = this.engine.tileAt(this.selectedTile.x, this.selectedTile.y);
      if (!tile || !tile.building) return;
      this.openAlmanac(tile.building.id, "cards");
    }
    installEcoFilterSelected() {
      if (!this.selectedTile || !this.engine) return;
      const res = this.engine.installEcoFilter(this.selectedTile.x, this.selectedTile.y);
      if (res.ok) {
        this.sound.playUpgrade();
        this._flushEngineEvents();
        this.persistSave();
      } else {
        this.sound.playError();
        this.vfx.addBanner(res.reason || "\u65E0\u6CD5\u5B89\u88C5\u6EE4\u7F51", "#F87171");
      }
    }
    hostFestivalSelected() {
      if (!this.selectedTile || !this.engine) return;
      const res = this.engine.hostFestival(this.selectedTile.x, this.selectedTile.y);
      if (res.ok) {
        this._flushEngineEvents();
        this.persistSave();
      } else {
        this.sound.playError();
        this.vfx.addBanner(res.reason || "\u6682\u65E0\u6CD5\u4E3E\u529E\u76DB\u4F1A", "#F87171");
      }
    }
    applyBailout() {
      if (!this.engine) return;
      const res = this.engine.applyBailout();
      if (res.ok) {
        this.sound.playFanfare();
        this._flushEngineEvents();
        this.persistSave();
      } else {
        this.sound.playError();
        this.vfx.addBanner(res.reason || "\u5F53\u524D\u65E0\u9700\u7EBE\u56F0", "#FBBF24");
      }
    }
    closeOverlay() {
      this.sound.playClick();
      this.overlay = null;
    }
    openBuildPanel(panelId, facilityId = null) {
      var _a, _b, _c;
      this.sound.playClick();
      if (this.guideline.isIntro) this.guideline.dismissIntro();
      if (this.guideline.readyToClaim) {
        this.claimGuidelineReward();
      }
      this.overlay = null;
      this.selectedTile = null;
      this.selectedExpansion = null;
      this.pendingPlacement = null;
      this.pendingRoad = null;
      if (panelId === "expand") {
        this.openExpandMode();
        return;
      }
      if (panelId === "services_menu") {
        this.buildPanel = this.buildPanel === "services_menu" ? null : "services_menu";
        return;
      }
      this.buildPanel = panelId;
      this.trayOffset = 0;
      if (panelId === "bulldoze") {
        this.tool = "bulldoze";
        return;
      }
      this.tool = "build";
      if (panelId === "road") {
        this.activeCategory = "roads";
        this.selectedFacility = facilityId || "road";
        this.networkElevation = ((_a = FACILITY_MAP[this.selectedFacility]) == null ? void 0 : _a.defaultElevation) || 0;
        return;
      }
      const list = PANEL_FACILITIES[panelId] || [];
      const pick = facilityId || list.find((id) => {
        const def = FACILITY_MAP[id];
        return def && def.tier <= this.engine.mayorTier;
      }) || list[0];
      if (pick) {
        this.selectedFacility = pick;
        this.activeCategory = ((_b = FACILITY_MAP[pick]) == null ? void 0 : _b.cat) || "zones";
        this.networkElevation = ((_c = FACILITY_MAP[pick]) == null ? void 0 : _c.defaultElevation) || 0;
        this._ensureTrayShows(panelId, pick);
      }
    }
    _ensureTrayShows(panelId, facId) {
      const list = PANEL_FACILITIES[panelId] || [];
      const idx = list.indexOf(facId);
      if (idx < 0 || list.length <= 4) {
        this.trayOffset = 0;
        return;
      }
      const visible = 3;
      const maxOff = Math.max(0, list.length - visible);
      if (idx < this.trayOffset) this.trayOffset = idx;
      else if (idx >= this.trayOffset + visible) this.trayOffset = Math.min(maxOff, idx - visible + 1);
    }
    scrollTray(delta) {
      const list = PANEL_FACILITIES[this.buildPanel] || [];
      if (list.length <= 4) return;
      const visible = 3;
      const maxOff = Math.max(0, list.length - visible);
      const next = clamp2(this.trayOffset + delta, 0, maxOff);
      if (next !== this.trayOffset) {
        this.sound.playClick();
        this.trayOffset = next;
      }
    }
    closeBuildPanel(silent = false) {
      if (!silent) this.sound.playClick();
      this.buildPanel = null;
      this.trayOffset = 0;
      this.pendingPlacement = null;
      this.pendingRoad = null;
      this.selectedExpansion = null;
      this.tool = "inspect";
    }
    // ============ 城市领土扩建交互（点击边界新区或进入领土规划模式） ============
    openExpandMode(sx = null, sy = null) {
      if (!this.engine) return;
      this.sound.playClick();
      if (this.guideline.isIntro) this.guideline.dismissIntro();
      this.overlay = null;
      this.selectedTile = null;
      this.pendingPlacement = null;
      this.pendingRoad = null;
      this.buildPanel = "expand";
      this.tool = "inspect";
      if (Number.isInteger(sx) && Number.isInteger(sy)) {
        this.selectExpansionSector(sx, sy, { focus: true });
        return;
      }
      const candidates = this.engine.getExpandableSectors({ adjacentOnly: true });
      if (candidates.length > 0) {
        const pick = candidates[0].def;
        this.selectedExpansion = { sx: pick.sx, sy: pick.sy };
        this.panToTile(pick.x0 + (SECTOR_SIZE - 1) * 0.5, pick.y0 + (SECTOR_SIZE - 1) * 0.5, {
          targetZoom: Math.min(this.camera.zoom, this.isLandscape ? 0.58 : 0.64)
        });
      } else {
        this.selectedExpansion = null;
        this.vfx.addBanner("\u{1F3C6} \u5168\u57CE 36 \u4E2A\u884C\u653F\u533A\u5DF2\u5168\u90E8\u89E3\u9501\uFF01", "#FBBF24");
      }
    }
    selectExpansionSector(sx, sy, { focus = false } = {}) {
      if (!this.engine) return;
      const chk = this.engine.canExpandSector(sx, sy);
      if (!chk || !chk.def) return;
      if (chk.alreadyUnlocked) {
        this.selectedExpansion = null;
        return;
      }
      if (!chk.adjacent) {
        this.sound.playError();
        this.vfx.addBanner("\u8BF7\u5148\u89E3\u9501\u4E0E\u4E4B\u76F8\u90BB\u7684\u9886\u571F", "#FBBF24");
        return;
      }
      this.sound.playClick();
      this.selectedTile = null;
      this.selectedExpansion = { sx, sy };
      if (focus) {
        this.panToTile(chk.def.x0 + (SECTOR_SIZE - 1) * 0.5, chk.def.y0 + (SECTOR_SIZE - 1) * 0.5, {
          targetZoom: Math.min(this.camera.zoom, this.isLandscape ? 0.6 : 0.68)
        });
      }
    }
    confirmLandExpansion() {
      if (!this.selectedExpansion || !this.engine) return;
      const { sx, sy } = this.selectedExpansion;
      const res = this.engine.expandSector(sx, sy);
      if (res.ok) {
        this.selectedExpansion = null;
        this._flushEngineEvents();
        this.persistSave();
      } else {
        this.sound.playError();
        this.vfx.addBanner(res.reason || "\u6682\u4E0D\u53EF\u6269\u5EFA\u8BE5\u9886\u571F", "#F87171");
      }
    }
    cancelLandExpansion() {
      this.sound.playClick();
      this.selectedExpansion = null;
    }
    // 兼容旧测试与快捷键的分类/工具切换接口
    selectCategory(catId) {
      if (catId === "roads") this.openBuildPanel("road");
      else if (catId === "utilities") this.openBuildPanel("power");
      else this.openBuildPanel(catId);
    }
    selectFacility(facId, { spawnPreview = true } = {}) {
      if (this.guideline.isIntro) this.guideline.dismissIntro();
      const def = FACILITY_MAP[facId];
      if (!def || !this.engine) return;
      if (def.tier > this.engine.mayorTier) {
        this.sound.playError();
        const hint = this.engine.getTierUnlockHint(def.tier);
        this.vfx.addBanner(`\u{1F512}\u300C${def.name}\u300D${hint}`, "#FBBF24");
        return;
      }
      this.sound.playClick();
      this.tool = "build";
      this.selectedFacility = facId;
      this.activeCategory = def.cat;
      this.selectedTile = null;
      if (this.buildPanel) this._ensureTrayShows(this.buildPanel, facId);
      if (def.isRoad || def.isTrack) {
        this.buildPanel = def.isTrack ? "transit" : "road";
        this.networkElevation = def.defaultElevation || 0;
        this.pendingPlacement = null;
        this.pendingRoad = null;
        return;
      }
      this.pendingRoad = null;
      if (spawnPreview) {
        const spot = this._findBestPlacementSpot(facId);
        if (spot) {
          this.pendingPlacement = { facilityId: facId, x: spot.x, y: spot.y, dragging: false };
          const [sx, sy] = this.renderer.gridToScreen(spot.x, spot.y, this.camera, this.H, this.W);
          if (sx < 60 || sx > this.W - 60 || sy < 90 || sy > this.H - 185) {
            this.panToTile(spot.x, spot.y);
          }
        }
      }
    }
    _findBestPlacementSpot(facId) {
      if (!this.engine) return null;
      if (this.guideline.active) {
        const st = this.guideline.currentStep;
        if (st && st.facility === facId) {
          const targets = this.guideline.getTargetTiles(this.engine);
          for (const pt of targets) {
            if (this.checkBlueprintPlacement(pt.x, pt.y, facId).ok) return pt;
          }
        }
      }
      const centerCell = this.renderer.screenToGrid(this.W * 0.5, this.H * 0.42, this.camera, this.H, this.W);
      const [hx, hy] = this.engine.stats.cityHallPos;
      const cx = centerCell ? centerCell.x : hx;
      const cy = centerCell ? centerCell.y : hy + 1;
      let best = null;
      let bestDist = Infinity;
      for (const t of this.engine.grid) {
        if (!t.unlocked || t.building) continue;
        if (!this.checkBlueprintPlacement(t.x, t.y, facId).ok) continue;
        const bonus = this.engine.isAdjacentToRoad(t.x, t.y) ? 0 : 8;
        const d = Math.hypot(t.x - cx, t.y - cy) + bonus;
        if (d < bestDist) {
          bestDist = d;
          best = { x: t.x, y: t.y };
        }
      }
      return best || { x: Math.round(cx), y: Math.round(cy) };
    }
    selectTool(toolName) {
      this.sound.playClick();
      if (toolName === "bulldoze") {
        this.openBuildPanel("bulldoze");
      } else if (toolName === "inspect") {
        this.closeBuildPanel(true);
      } else {
        this.tool = toolName;
      }
    }
    // ============ 道路/高速/轨交走廊（直线 + 曲线折弯 + 标高 + 跨河桥预览 ✓ / ✕） ============
    _computeRoadCorridor(start, end, mode = this.networkToolMode) {
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const cells = [];
      if (mode === "curve" && dx !== 0 && dy !== 0) {
        const stepX = dx > 0 ? 1 : -1;
        const stepY = dy > 0 ? 1 : -1;
        if (this._ptr.curveHoriz) {
          for (let x = start.x; x !== end.x + stepX; x += stepX) {
            if (x >= 0 && x < MAX_GRID_SIZE) cells.push({ x, y: start.y });
          }
          for (let y = start.y + stepY; y !== end.y + stepY; y += stepY) {
            if (y >= 0 && y < MAX_GRID_SIZE) cells.push({ x: end.x, y });
          }
        } else {
          for (let y = start.y; y !== end.y + stepY; y += stepY) {
            if (y >= 0 && y < MAX_GRID_SIZE) cells.push({ x: start.x, y });
          }
          for (let x = start.x + stepX; x !== end.x + stepX; x += stepX) {
            if (x >= 0 && x < MAX_GRID_SIZE) cells.push({ x, y: end.y });
          }
        }
        return cells;
      }
      if (Math.abs(dx) >= Math.abs(dy)) {
        const step = dx >= 0 ? 1 : -1;
        for (let x = start.x; x !== end.x + step; x += step) {
          if (x >= 0 && x < MAX_GRID_SIZE) cells.push({ x, y: start.y });
        }
      } else {
        const step = dy >= 0 ? 1 : -1;
        for (let y = start.y; y !== end.y + step; y += step) {
          if (y >= 0 && y < MAX_GRID_SIZE) cells.push({ x: start.x, y });
        }
      }
      return cells;
    }
    confirmPendingRoad() {
      if (!this.pendingRoad || !this.engine) return;
      const { cells, facilityId } = this.pendingRoad;
      const res = this.engine.buildRoadLine(cells, facilityId || "road", { elevation: this.networkElevation });
      this.pendingRoad = null;
      if (res.ok) {
        this._flushEngineEvents();
        this._syncGuidelineAfterMutation();
        this.persistSave();
      } else {
        this.sound.playError();
        this.vfx.addBanner("\u8BE5\u6BB5\u65E0\u6CD5\u94FA\u8BBE\u6216\u8D44\u91D1\u4E0D\u8DB3", "#F87171");
      }
    }
    cancelPendingRoad() {
      this.sound.playClick();
      this.pendingRoad = null;
    }
    // ============ 蓝图建筑 3D 预览确认 ✓ / 取消 ✕（参考视频 00:20–01:08） ============
    confirmPendingPlacement() {
      if (!this.pendingPlacement || !this.engine) return;
      const { facilityId, x, y } = this.pendingPlacement;
      const chk = this.checkBlueprintPlacement(x, y, facilityId);
      if (!chk.ok) {
        this.sound.playError();
        this.vfx.addBanner(chk.reason || "\u8BF7\u62D6\u81F3\u7EFF\u8272\u53EF\u5EFA\u5730\u5757", "#F87171");
        return;
      }
      const res = this.engine.build(x, y, facilityId);
      if (res.ok) {
        this.pendingPlacement = null;
        this._flushEngineEvents();
        this._syncGuidelineAfterMutation();
        this.persistSave();
      } else {
        this.sound.playError();
        this.vfx.addBanner(res.reason || "\u65E0\u6CD5\u5728\u6B64\u5EFA\u9020", "#F87171");
      }
    }
    cancelPendingPlacement() {
      this.sound.playClick();
      this.pendingPlacement = null;
    }
    // ============ 视图、速度、昼夜与相机控制 ============
    cycleOverlay() {
      this.sound.playClick();
      const idx = OVERLAY_MODES.findIndex((o) => o.id === this.overlayMode);
      this.overlayMode = OVERLAY_MODES[(idx + 1) % OVERLAY_MODES.length].id;
    }
    cycleSpeed() {
      this.sound.playClick();
      const eng = this.activeEngine;
      if (!eng) return;
      const seq = [1, 2, 3, 0];
      const next = seq[(seq.indexOf(eng.speed) + 1) % seq.length];
      eng.setSpeed(next);
    }
    cycleLighting() {
      this.sound.playClick();
      const eng = this.activeEngine;
      if (!eng) return;
      eng.cycleLighting();
      this.persistSave();
    }
    _getCameraPanBounds() {
      const z = Math.max(MIN_ZOOM, this.camera.zoom);
      const maxSpanX = MAX_GRID_SIZE * ISO_TW * 1.05 * z;
      const maxSpanY = MAX_GRID_SIZE * ISO_TH * 1.15 * z;
      return {
        minX: -maxSpanX,
        maxX: maxSpanX,
        minY: -maxSpanY,
        maxY: maxSpanY
      };
    }
    _clampCamera() {
      const pb = this._getCameraPanBounds();
      this.camera.panX = clamp2(this.camera.panX, pb.minX, pb.maxX);
      this.camera.panY = clamp2(this.camera.panY, pb.minY, pb.maxY);
    }
    panToTile(gx, gy, { targetZoom = null } = {}) {
      if (targetZoom !== null) {
        this.camera.zoom = clamp2(targetZoom, MIN_ZOOM, MAX_ZOOM);
      }
      const vp = this.renderer.getViewport(this.H, this.W);
      const tw = ISO_TW * this.camera.zoom;
      const th = ISO_TH * this.camera.zoom;
      const targetScreenY = this.isLandscape ? this.H * 0.44 : this.H * 0.42;
      this.camera.panX = -(gx - gy) * tw;
      this.camera.panY = targetScreenY - vp.cy - (gx + gy - (MAX_GRID_SIZE - 1)) * th;
      this._camVel = { x: 0, y: 0 };
      this._clampCamera();
    }
    // 一键全览整个城市（在「已解锁城区全览」与「48×48 全版图宏览」间智能切换！）
    fitCity(forceMacro = null) {
      this.sound.playClick();
      const eng = this.activeEngine;
      if (!eng) return;
      const macro = forceMacro !== null ? !!forceMacro : this._fitMacroToggle;
      this._fitMacroToggle = !macro;
      const b = macro ? { minX: 0, minY: 0, maxX: MAX_GRID_SIZE - 1, maxY: MAX_GRID_SIZE - 1 } : eng.getUnlockedBounds();
      const cx = (b.minX + b.maxX) * 0.5;
      const cy = (b.minY + b.maxY) * 0.5;
      const spanTiles = Math.max(12, b.maxX - b.minX + 1 + (b.maxY - b.minY + 1));
      const availW = this.W * (this.isLandscape ? 0.78 : 0.9);
      const availH = this.H * (this.isLandscape ? 0.7 : 0.68);
      const zW = availW / (spanTiles * ISO_TW * 1.05);
      const zH = availH / (spanTiles * ISO_TH * 1.12);
      const targetZoom = clamp2(Math.min(zW, zH), MIN_ZOOM, 1.15);
      this.panToTile(cx, cy, { targetZoom });
    }
    zoomBy(delta) {
      this.camera.zoom = clamp2(this.camera.zoom + delta, MIN_ZOOM, MAX_ZOOM);
      this._clampCamera();
    }
    onPinch(ratio) {
      if (this.screen !== "playing" || this.overlay) return;
      this.camera.zoom = clamp2(this.camera.zoom * ratio, MIN_ZOOM, MAX_ZOOM);
      this._clampCamera();
    }
    resetCamera() {
      const eng = this.activeEngine;
      const [hx, hy] = eng ? eng.stats.cityHallPos : [CORE_OFFSET + 7, CORE_OFFSET + 6];
      this.panToTile(hx, hy + 0.8, { targetZoom: this.isLandscape ? 0.88 : 1.02 });
    }
    // ============ 市政法令、税率、债券、任务、事件与建筑操作 ============
    setTaxRate(rate) {
      this.sound.playClick();
      this.engine.setTaxRate(rate);
      this._flushEngineEvents();
      this.persistSave();
    }
    togglePolicy(id) {
      const res = this.engine.togglePolicy(id);
      if (res.ok) {
        this.sound.playClick();
        this._flushEngineEvents();
        this.persistSave();
      } else {
        this.sound.playError();
        this.vfx.addBanner(res.reason || "\u6682\u4E0D\u53EF\u542F\u7528", "#F87171");
      }
    }
    issueBond() {
      const res = this.engine.issueBond();
      if (res.ok) {
        this.sound.playCoin();
        this._flushEngineEvents();
        this.persistSave();
      } else {
        this.sound.playError();
        this.vfx.addBanner(res.reason || "\u65E0\u6CD5\u53D1\u884C\u503A\u5238", "#F87171");
      }
    }
    claimQuest(id) {
      const res = this.engine.claimQuest(id);
      if (res.ok) {
        this.sound.playFanfare();
        this._flushEngineEvents();
        this.persistSave();
      } else {
        this.sound.playError();
      }
    }
    resolveEvent(choice) {
      const res = this.engine.resolveEvent(choice);
      if (res.ok) {
        this.sound.playCoin();
        this.overlay = null;
        this._flushEngineEvents();
        this.persistSave();
      }
    }
    upgradeSelected() {
      if (!this.selectedTile || !this.engine) return;
      const res = this.engine.upgradeBuilding(this.selectedTile.x, this.selectedTile.y);
      if (res.ok) {
        this._flushEngineEvents();
        this.persistSave();
      } else {
        this.sound.playError();
        this.vfx.addBanner(res.reason || "\u65E0\u6CD5\u5347\u7EA7", "#F87171");
      }
    }
    setSelectedTrackElevation(elevation) {
      if (!this.selectedTile || !this.engine) return;
      const res = this.engine.setTrackElevation(this.selectedTile.x, this.selectedTile.y, elevation);
      if (res.ok) {
        this._flushEngineEvents();
        this.persistSave();
        const lbl = res.elevation > 0 ? "+10m \u9AD8\u67B6\u6865" : res.elevation < 0 ? "-10m \u5730\u4E0B\u96A7\u9053" : "0m \u5730\u9762\u7EBF";
        this.vfx.addBanner(`\u{1F686} \u8F68\u9053\u5DF2\u6539\u5EFA\u4E3A ${lbl}`, "#38BDF8");
      } else {
        this.sound.playError();
        this.vfx.addBanner(res.reason || "\u65E0\u6CD5\u5207\u6362\u6807\u9AD8", "#F87171");
      }
    }
    bulldozeSelected() {
      if (!this.selectedTile || !this.engine) return;
      const res = this.engine.bulldoze(this.selectedTile.x, this.selectedTile.y);
      if (res.ok) {
        this.selectedTile = null;
        this._flushEngineEvents();
        this.persistSave();
      } else {
        this.sound.playError();
        this.vfx.addBanner(res.reason || "\u4E0D\u53EF\u62C6\u9664", "#F87171");
      }
    }
    _flushEngineEvents() {
      if (!this.engine) return;
      const evs = this.engine.drainEvents();
      const proj = (gx, gy) => this.renderer.gridToScreen(gx, gy, this.camera, this.H);
      this.vfx.handleEvents(evs, proj);
      this.sound.handleEvents(evs);
    }
    // ============ 统一指针输入处理 ============
    _findButton(x, y) {
      const list = this.renderer.buttons;
      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i];
        if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          return b;
        }
      }
      return null;
    }
    _inMapViewport(y, x = null) {
      if (this.visitingShowcase) return y >= 54 && y <= this.H - 12;
      if (this.isLandscape) {
        const bottomReserve2 = this.selectedExpansion ? 182 : this.buildPanel && this.buildPanel !== "bulldoze" ? 162 : 72;
        if (y < 52 || y > this.H - bottomReserve2) return false;
        if (x !== null && this._hitMinimap(x, y)) return false;
        return true;
      }
      const bottomReserve = this.selectedExpansion ? 176 : this.buildPanel === "expand" ? 152 : this.buildPanel && this.buildPanel !== "services_menu" && this.buildPanel !== "bulldoze" ? 160 : this.buildPanel === "bulldoze" ? 76 : 12;
      return y >= 56 && y <= this.H - bottomReserve;
    }
    _hitMinimap(x, y) {
      const mm = this.renderer.minimapRect;
      if (!mm) return false;
      return x >= mm.x && x <= mm.x + mm.w && y >= mm.y && y <= mm.y + mm.h;
    }
    _panFromMinimap(x, y) {
      const mm = this.renderer.minimapRect;
      if (!mm) return false;
      const dx = (x - mm.cx) / mm.tw;
      const dy = (y - mm.cy) / mm.th + (MAX_GRID_SIZE - 1);
      const gx = clamp2((dx + dy) * 0.5, 0, MAX_GRID_SIZE - 1);
      const gy = clamp2((dy - dx) * 0.5, 0, MAX_GRID_SIZE - 1);
      this.panToTile(gx, gy);
      return true;
    }
    _applyMapTap(gx, gy) {
      var _a;
      if (this.visitingShowcase || !this.engine) return;
      if (this.buildPanel === "services_menu") {
        this.buildPanel = null;
        return;
      }
      if (this.buildPanel === "expand") {
        const tile2 = this.engine.tileAt(gx, gy);
        if (tile2 && !tile2.unlocked) {
          this.selectExpansionSector(tile2.sectorX, tile2.sectorY, { focus: false });
        } else {
          this.selectedExpansion = null;
        }
        return;
      }
      if (this.buildPanel === "bulldoze" || this.tool === "bulldoze") {
        const res = this.engine.bulldoze(gx, gy);
        if (res.ok) {
          this._flushEngineEvents();
          this.persistSave();
        } else {
          this.sound.playError();
        }
        return;
      }
      if (this.isRoadDrawingTool()) {
        const targets = this.guideline.active && ((_a = this.guideline.currentStep) == null ? void 0 : _a.id) === "road" ? this.guideline.getTargetTiles(this.engine) : [];
        const hitGuide = targets.some((pt) => pt.x === gx && pt.y === gy);
        if (hitGuide && targets.length >= 2) {
          const s = targets[0];
          const e = targets[targets.length - 1];
          this.pendingRoad = {
            start: s,
            end: e,
            cells: this._computeRoadCorridor(s, e),
            facilityId: this.selectedFacility || "road",
            dragging: false
          };
        } else {
          this.pendingRoad = {
            start: { x: gx, y: gy },
            end: { x: gx, y: gy },
            cells: [{ x: gx, y: gy }],
            facilityId: this.selectedFacility || "road",
            dragging: false
          };
        }
        this.sound.playClick();
        return;
      }
      if (this.buildPanel && this.tool === "build") {
        if (this.pendingPlacement) {
          if (this.pendingPlacement.x === gx && this.pendingPlacement.y === gy) {
            this.confirmPendingPlacement();
          } else {
            this.pendingPlacement.x = gx;
            this.pendingPlacement.y = gy;
            this.sound.playClick();
          }
        } else if (this.selectedFacility) {
          this.pendingPlacement = { facilityId: this.selectedFacility, x: gx, y: gy, dragging: false };
          this.sound.playClick();
        }
        return;
      }
      const tile = this.engine.tileAt(gx, gy);
      if (tile && !tile.unlocked) {
        if (!this.guideline.active) {
          this.selectExpansionSector(tile.sectorX, tile.sectorY, { focus: false });
        }
        return;
      }
      this.selectedExpansion = null;
      if (tile && tile.building) {
        this.selectedTile = { x: gx, y: gy };
        this.sound.playClick();
      } else {
        this.selectedTile = null;
      }
    }
    onPointer(type, x, y) {
      if (type === "hover") {
        if (this.screen === "playing" && !this.overlay && !this.visitingShowcase && this._inMapViewport(y, x)) {
          this.hoverTile = this.renderer.screenToGrid(x, y, this.camera, this.H, this.W);
        } else {
          this.hoverTile = null;
        }
        return;
      }
      if (type === "down") {
        this.sound.unlock();
        this._camVel = { x: 0, y: 0 };
        if (this.screen === "playing" && this.guideline.isIntro) {
          this.guideline.dismissIntro();
          this.sound.playClick();
          return;
        }
        const btn = this._findButton(x, y);
        if (btn) {
          this._ptr.down = true;
          this._ptr.onButton = true;
          this._ptr.startX = x;
          this._ptr.startY = y;
          this._ptr.lastX = x;
          this._ptr.lastY = y;
          this._ptr.cardDragFac = btn.dragFacilityId || null;
          btn.onClick();
          return;
        }
        if (this.screen === "playing" && !this.overlay && this._hitMinimap(x, y)) {
          this._ptr.down = true;
          this._ptr.onButton = false;
          this._ptr.draggingMinimap = true;
          this._panFromMinimap(x, y);
          return;
        }
        if (this.overlay) {
          this._ptr.down = true;
          this._ptr.onButton = true;
          this._ptr.cardDragFac = null;
          return;
        }
        if (this.buildPanel === "services_menu") {
          this.buildPanel = null;
          this._ptr.down = true;
          this._ptr.onButton = true;
          return;
        }
        this._ptr.down = true;
        this._ptr.onButton = false;
        this._ptr.cardDragFac = null;
        this._ptr.startX = x;
        this._ptr.startY = y;
        this._ptr.lastX = x;
        this._ptr.lastY = y;
        this._ptr.panning = false;
        this._ptr.draggingRoad = false;
        this._ptr.draggingMinimap = false;
        this._ptr.repositioningPending = false;
        this._ptr.traySwiping = false;
        if (this.screen === "playing" && !this.visitingShowcase && this._inMapViewport(y, x)) {
          const cell = this.renderer.screenToGrid(x, y, this.camera, this.H, this.W);
          this.hoverTile = cell;
          if (this.pendingPlacement && cell && Math.abs(cell.x - this.pendingPlacement.x) <= 1 && Math.abs(cell.y - this.pendingPlacement.y) <= 1) {
            this._ptr.repositioningPending = true;
            this.pendingPlacement.dragging = true;
            this.pendingPlacement.x = cell.x;
            this.pendingPlacement.y = cell.y;
            return;
          }
          if (this.isRoadDrawingTool() && cell) {
            this._ptr.draggingRoad = true;
            this._ptr.curveHoriz = true;
            this.pendingRoad = {
              start: { x: cell.x, y: cell.y },
              end: { x: cell.x, y: cell.y },
              cells: [{ x: cell.x, y: cell.y }],
              facilityId: this.selectedFacility || "road",
              dragging: true
            };
            return;
          }
        }
        return;
      }
      if (type === "move") {
        if (!this._ptr.down || this.screen !== "playing" || this.overlay) return;
        if (this._ptr.draggingMinimap) {
          this._panFromMinimap(x, y);
          return;
        }
        if (this._ptr.onButton && !this.visitingShowcase) {
          const dxTot = x - this._ptr.startX;
          const dyTot = y - this._ptr.startY;
          const inTrayY = this._ptr.startY >= this.H - 168 && this._ptr.startY <= this.H - 52;
          if (inTrayY && !this._ptr.traySwiping && Math.abs(dxTot) > 30 && Math.abs(dxTot) > Math.abs(dyTot) * 1.35) {
            this._ptr.traySwiping = true;
            this.scrollTray(dxTot < 0 ? 2 : -2);
            this._ptr.lastX = x;
            this._ptr.lastY = y;
            return;
          }
          if (this._ptr.cardDragFac && !this._ptr.traySwiping && Math.hypot(dxTot, dyTot) > 14 && y < this.H - 130) {
            const cell = this.renderer.screenToGrid(x, y, this.camera, this.H, this.W);
            if (cell) {
              this.pendingPlacement = { facilityId: this._ptr.cardDragFac, x: cell.x, y: cell.y, dragging: true };
              this.hoverTile = cell;
            }
          }
          this._ptr.lastX = x;
          this._ptr.lastY = y;
          return;
        }
        if (this._ptr.onButton) return;
        if (this._ptr.repositioningPending && this.pendingPlacement) {
          const cell = this.renderer.screenToGrid(x, y, this.camera, this.H, this.W);
          if (cell) {
            this.pendingPlacement.x = cell.x;
            this.pendingPlacement.y = cell.y;
            this.hoverTile = cell;
          }
          this._ptr.lastX = x;
          this._ptr.lastY = y;
          return;
        }
        if (this._ptr.draggingRoad && this.pendingRoad) {
          const cell = this.renderer.screenToGrid(x, y, this.camera, this.H, this.W);
          if (cell) {
            this.hoverTile = cell;
            const ddx = Math.abs(cell.x - this.pendingRoad.start.x);
            const ddy = Math.abs(cell.y - this.pendingRoad.start.y);
            if (this.pendingRoad.cells.length <= 2 && ddx + ddy >= 1) {
              this._ptr.curveHoriz = ddx >= ddy;
            }
            const cells = this._computeRoadCorridor(this.pendingRoad.start, cell);
            this.pendingRoad.end = cells[cells.length - 1];
            this.pendingRoad.cells = cells;
          }
          this._ptr.lastX = x;
          this._ptr.lastY = y;
          return;
        }
        const dist = Math.hypot(x - this._ptr.startX, y - this._ptr.startY);
        if (dist > 8) this._ptr.panning = true;
        if (this._ptr.panning) {
          const dx = x - this._ptr.lastX;
          const dy = y - this._ptr.lastY;
          this.camera.panX += dx;
          this.camera.panY += dy;
          this._clampCamera();
          this._camVel.x = dx * 16;
          this._camVel.y = dy * 16;
        }
        this._ptr.lastX = x;
        this._ptr.lastY = y;
        return;
      }
      if (type === "up") {
        const wasDown = this._ptr.down;
        const onBtn = this._ptr.onButton;
        const wasPan = this._ptr.panning;
        const wasRoad = this._ptr.draggingRoad;
        const wasMini = this._ptr.draggingMinimap;
        const wasRepos = this._ptr.repositioningPending;
        const moveDist = Math.hypot(x - this._ptr.startX, y - this._ptr.startY);
        this._ptr.down = false;
        this._ptr.onButton = false;
        this._ptr.cardDragFac = null;
        this._ptr.panning = false;
        this._ptr.draggingRoad = false;
        this._ptr.draggingMinimap = false;
        this._ptr.repositioningPending = false;
        this._ptr.traySwiping = false;
        if (wasMini) return;
        if (this.pendingPlacement && this.pendingPlacement.dragging) {
          this.pendingPlacement.dragging = false;
          return;
        }
        if (wasRoad && this.pendingRoad) {
          this.pendingRoad.dragging = false;
          if (moveDist < 10 && this.pendingRoad.cells.length === 1) {
            this._applyMapTap(this.pendingRoad.start.x, this.pendingRoad.start.y);
          }
          return;
        }
        if (!wasDown || onBtn || wasPan || wasRepos) return;
        if (this.screen === "playing" && !this.overlay && !this.visitingShowcase && this._inMapViewport(y, x)) {
          const cell = this.renderer.screenToGrid(x, y, this.camera, this.H, this.W);
          if (cell) this._applyMapTap(cell.x, cell.y);
        }
      }
    }
    onWheel(deltaY) {
      if (this.screen !== "playing" || this.overlay) return;
      this.zoomBy(deltaY < 0 ? 0.08 : -0.08);
    }
    onKey(code, isDown) {
      if (!isDown || this.screen !== "playing") return;
      if (code === "Escape") {
        if (this.visitingShowcase) this.exitShowcase();
        else if (this.selectedExpansion) this.cancelLandExpansion();
        else if (this.pendingPlacement) this.cancelPendingPlacement();
        else if (this.pendingRoad) this.cancelPendingRoad();
        else if (this.buildPanel) this.closeBuildPanel();
        else if (this.overlay) this.closeOverlay();
        else this.openOverlay("menu");
        return;
      }
      if (this.overlay) return;
      const panStep = 28;
      if (code === "ArrowUp" || code === "KeyW") this.camera.panY += panStep;
      if (code === "ArrowDown" || code === "KeyS") this.camera.panY -= panStep;
      if (code === "ArrowLeft" || code === "KeyA") this.camera.panX += panStep;
      if (code === "ArrowRight" || code === "KeyD") this.camera.panX -= panStep;
      this._clampCamera();
      if (code === "Equal" || code === "NumpadAdd") this.zoomBy(0.12);
      if (code === "Minus" || code === "NumpadSubtract") this.zoomBy(-0.12);
      if (code === "Space") this.cycleSpeed();
      if (code === "KeyF") this.fitCity();
      if (code === "KeyI") this.toggleInfoPanel();
      if (code === "KeyM") this.toggleMinimap();
      if (code === "PageUp") this.adjustElevation(1);
      if (code === "PageDown") this.adjustElevation(-1);
    }
    // ============ 主循环 ============
    start() {
      if (this.running) return;
      this.running = true;
      this.lastTime = 0;
      this._loopErrCount = 0;
      const loop = (ts) => {
        if (!this.running) return;
        const dt = this.lastTime ? Math.min(0.05, Math.max(1e-3, (ts - this.lastTime) / 1e3)) : 1 / 60;
        this.lastTime = ts;
        try {
          this.tick(dt);
          this.draw();
          this._loopErrCount = 0;
        } catch (err) {
          this._loopErrCount = (this._loopErrCount || 0) + 1;
          if (this._loopErrCount <= 3 && typeof console !== "undefined" && console.error) {
            console.error("[PocketMayor] Frame error recovered:", err);
          }
        }
        if (this.running) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
    tick(dt) {
      this.vfx.step(dt);
      if (!this._ptr.down && (Math.abs(this._camVel.x) > 1 || Math.abs(this._camVel.y) > 1)) {
        this.camera.panX += this._camVel.x * dt;
        this.camera.panY += this._camVel.y * dt;
        this._clampCamera();
        const decay = Math.pow(0.04, dt);
        this._camVel.x *= decay;
        this._camVel.y *= decay;
      }
      const eng = this.activeEngine;
      if (this.screen === "playing" && eng) {
        if (!this.overlay) {
          eng.step(dt);
          if (!this.visitingShowcase) {
            this._flushEngineEvents();
            const gRes = this.guideline.step(dt, this.engine);
            if (gRes && gRes.advanced) this.sound.playStepComplete();
          }
        }
        const k = 1 - Math.exp(-dt * 9);
        this.displayCash += (eng.cash - this.displayCash) * k;
        this.displayPop += (eng.stats.population - this.displayPop) * k;
        this.displayBills += ((eng.cityBills || 50) - this.displayBills) * k;
        if (!this.visitingShowcase) {
          this._saveTimer += dt;
          if (this._saveTimer >= 6) {
            this._saveTimer = 0;
            this.persistSave();
          }
        }
      }
    }
    draw() {
      if (!this.ctx) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.setTransform(this.bw / this.W, 0, 0, this.bh / this.H, 0, 0);
      this.renderer.render(ctx, this, this.H, this.W);
      ctx.restore();
    }
  };

  // src/platform-web.js
  function computeLogicalSize(cssW, cssH, forceMode = "auto") {
    const safeW = Math.max(1, cssW);
    const safeH = Math.max(1, cssH);
    const aspect = safeW / safeH;
    const isLandscape = forceMode === "landscape" ? true : forceMode === "portrait" ? false : aspect > 1.05;
    if (isLandscape) {
      const rawW = 600 * aspect;
      if (rawW > 1280) {
        return { W: 1280, H: Math.max(460, 1280 / aspect), isLandscape: true };
      }
      if (rawW < 820) {
        return { W: 820, H: Math.max(480, 820 / aspect), isLandscape: true };
      }
      return { W: rawW, H: 600, isLandscape: true };
    }
    return { W: LOGICAL_W, H: Math.max(640, LOGICAL_W * safeH / safeW), isLandscape: false };
  }
  function createPlatform(canvas2) {
    let cssW = 1;
    let cssH = 1;
    let dpr = 1;
    let viewMode = "auto";
    let logicalW = LOGICAL_W;
    let logicalH = 844;
    let isLandscape = false;
    let pointerCb = null;
    let wheelCb = null;
    let pinchCb = null;
    const activeTouches = /* @__PURE__ */ new Map();
    let lastPinchDist = 0;
    const resizeCbs = [];
    const measure = () => {
      const r = canvas2.getBoundingClientRect();
      cssW = Math.max(1, r.width);
      cssH = Math.max(1, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const sz = computeLogicalSize(cssW, cssH, viewMode === "auto" ? "auto" : viewMode);
      logicalW = sz.W;
      logicalH = sz.H;
      isLandscape = sz.isLandscape;
    };
    measure();
    const getLogical = (clientX, clientY) => {
      const r = canvas2.getBoundingClientRect();
      const w = Math.max(1, r.width);
      const h = Math.max(1, r.height);
      return [(clientX - r.left) * logicalW / w, (clientY - r.top) * logicalH / h];
    };
    canvas2.addEventListener(
      "pointerdown",
      (e) => {
        e.preventDefault();
        try {
          canvas2.setPointerCapture(e.pointerId);
        } catch (err) {
        }
        const [x, y] = getLogical(e.clientX, e.clientY);
        if (e.pointerType === "touch") {
          activeTouches.set(e.pointerId, [x, y]);
          if (activeTouches.size === 2) {
            const pts = Array.from(activeTouches.values());
            lastPinchDist = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
            return;
          }
        }
        if (pointerCb) pointerCb("down", x, y);
      },
      { passive: false }
    );
    canvas2.addEventListener(
      "pointermove",
      (e) => {
        const [x, y] = getLogical(e.clientX, e.clientY);
        if (e.pointerType === "touch" && activeTouches.has(e.pointerId)) {
          activeTouches.set(e.pointerId, [x, y]);
          if (activeTouches.size === 2) {
            e.preventDefault();
            const pts = Array.from(activeTouches.values());
            const d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
            if (lastPinchDist > 8 && d > 8 && pinchCb) pinchCb(d / lastPinchDist);
            lastPinchDist = d;
            return;
          }
        }
        if (e.pointerType === "mouse" && e.buttons === 0) {
          if (pointerCb) pointerCb("hover", x, y);
          return;
        }
        e.preventDefault();
        if (pointerCb) pointerCb("move", x, y);
      },
      { passive: false }
    );
    const end = (e) => {
      if (e.pointerType === "touch") {
        activeTouches.delete(e.pointerId);
        if (activeTouches.size < 2) lastPinchDist = 0;
      }
      const [x, y] = getLogical(e.clientX, e.clientY);
      if (pointerCb) pointerCb("up", x, y);
    };
    canvas2.addEventListener("pointerup", end);
    canvas2.addEventListener("pointercancel", end);
    canvas2.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        if (wheelCb) wheelCb(e.deltaY);
      },
      { passive: false }
    );
    canvas2.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas2.addEventListener("dragstart", (e) => e.preventDefault());
    const notifyResize = () => {
      measure();
      for (const cb of resizeCbs) cb();
    };
    window.addEventListener("resize", notifyResize);
    window.addEventListener("orientationchange", () => setTimeout(notifyResize, 120));
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => notifyResize()).observe(canvas2);
    }
    return {
      env: "web",
      canvas: canvas2,
      prepare() {
        measure();
        const bw = Math.round(cssW * dpr);
        const bh = Math.round(cssH * dpr);
        if (canvas2.width !== bw || canvas2.height !== bh) {
          canvas2.width = bw;
          canvas2.height = bh;
        }
        return {
          ctx: canvas2.getContext("2d"),
          W: logicalW,
          H: logicalH,
          isLandscape,
          bw: canvas2.width,
          bh: canvas2.height
        };
      },
      setViewMode(mode) {
        viewMode = mode === "landscape" || mode === "portrait" ? mode : "auto";
        if (typeof document !== "undefined" && document.body) {
          document.body.classList.remove("view-portrait", "view-landscape");
          if (viewMode === "portrait") document.body.classList.add("view-portrait");
          else if (viewMode === "landscape") document.body.classList.add("view-landscape");
        }
        notifyResize();
      },
      getViewMode() {
        return viewMode;
      },
      onPointer(cb) {
        pointerCb = cb;
      },
      onWheel(cb) {
        wheelCb = cb;
      },
      onPinch(cb) {
        pinchCb = cb;
      },
      onResize(cb) {
        resizeCbs.push(cb);
      },
      loadSave() {
        try {
          return localStorage.getItem(SAVE_KEY);
        } catch (e) {
          return null;
        }
      },
      saveSave(data) {
        try {
          localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        } catch (e) {
        }
      },
      createImage() {
        return typeof Image !== "undefined" ? new Image() : null;
      },
      createAudioContext() {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          return AC ? new AC() : null;
        } catch (e) {
          return null;
        }
      }
    };
  }

  // src/main-web.js
  var canvas = document.getElementById("game");
  var platform = createPlatform(canvas);
  var game = new Game(platform);
  platform.onPointer((type, x, y) => game.onPointer(type, x, y));
  platform.onResize(() => game.resize());
  if (typeof platform.onWheel === "function") {
    platform.onWheel((dy) => game.onWheel(dy));
  }
  if (typeof platform.onPinch === "function") {
    platform.onPinch((ratio) => game.onPinch(ratio));
  }
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    game.onKey(e.code, true);
  });
  window.addEventListener("keyup", (e) => {
    game.onKey(e.code, false);
  });
  window.__POCKET_MAYOR__ = game;
  game.start();
})();
