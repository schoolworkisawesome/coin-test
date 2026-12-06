/* 자동매매 시뮬레이션 엔진
 * 매수: 종가가 buyMA(기본 120일선)를 위에서 아래로 뚫고 내려갈 때 (전일 종가 >= 전일 이평, 당일 종가 < 당일 이평)
 * 매도: 보유 중 종가가 sellMA(기본 60일선)를 위에서 아래로 뚫고 내려갈 때
 * 전량 매수 / 전량 매도, 수수료는 매수·매도 양쪽, 거래세는 매도에만 부과
 */
(function (root) {
  function sma(arr, p) {
    var out = [], sum = 0;
    for (var i = 0; i < arr.length; i++) {
      sum += arr[i];
      if (i >= p) sum -= arr[i - p];
      out.push(i >= p - 1 ? sum / p : null);
    }
    return out;
  }

  function runSim(data, o) {
    var n = data.length, c = data.map(function (x) { return x.c; });
    var mb = sma(c, o.buyMA), ms = sma(c, o.sellMA);
    var cash = o.capital, sh = 0, cur = null, pending = null;
    var trades = [], marks = [], eq = [];
    var first = -1, last = -1, bhQty = 0, bhCash = 0;

    function exec(side, price, i) {
      if (side === "buy" && sh === 0) {
        var q = Math.floor(cash / (price * (1 + o.fee)));
        if (q <= 0) return;
        var cost = q * price * (1 + o.fee);
        cash -= cost; sh = q;
        cur = { buyD: data[i].d, buyP: price, qty: q, cost: cost };
        marks.push({ i: i, d: data[i].d, side: "buy", p: price });
      } else if (side === "sell" && sh > 0) {
        var pr = sh * price * (1 - o.fee - o.tax);
        cash += pr;
        trades.push({ buyD: cur.buyD, buyP: cur.buyP, sellD: data[i].d, sellP: price,
                      qty: sh, pnl: pr - cur.cost, ret: pr / cur.cost - 1 });
        marks.push({ i: i, d: data[i].d, side: "sell", p: price });
        sh = 0; cur = null;
      }
    }

    for (var i = 0; i < n; i++) {
      var d = data[i].d;
      if (d < o.start || d > o.end) continue;
      if (first < 0) {
        first = i;
        bhQty = Math.floor(o.capital / (c[i] * (1 + o.fee)));
        bhCash = o.capital - bhQty * c[i] * (1 + o.fee);
      }
      last = i;

      if (pending) { exec(pending, data[i].o, i); pending = null; }   // 다음날 시가 체결

      if (i > 0) {
        var buySig  = sh === 0 && mb[i] != null && mb[i-1] != null && c[i-1] >= mb[i-1] && c[i] < mb[i];
        var sellSig = sh > 0   && ms[i] != null && ms[i-1] != null && c[i-1] >= ms[i-1] && c[i] < ms[i];
        var side = buySig ? "buy" : sellSig ? "sell" : null;
        if (side) { if (o.exec === "nextopen") pending = side; else exec(side, c[i], i); }
      }
      eq.push({ i: i, d: d, v: cash + sh * c[i], bh: bhCash + bhQty * c[i] });
    }
    if (first < 0) return { error: "선택한 기간에 해당하는 데이터가 없습니다." };

    var mdd = 0, mddBH = 0, pk = 0, pkBH = 0;
    eq.forEach(function (e) {
      pk = Math.max(pk, e.v); pkBH = Math.max(pkBH, e.bh);
      mdd = Math.min(mdd, e.v / pk - 1); mddBH = Math.min(mddBH, e.bh / pkBH - 1);
    });
    var fin = eq[eq.length - 1], wins = trades.filter(function (t) { return t.pnl > 0; }).length;
    var warn = [];
    if (mb[first] == null) warn.push("기간 시작 시점에 " + o.buyMA + "일 이동평균을 계산할 데이터가 부족합니다. 앞쪽 신호는 놓칠 수 있습니다.");
    return {
      data: data, mb: mb, ms: ms, first: first, last: last, eq: eq, trades: trades, marks: marks, warn: warn,
      open: cur ? { buyD: cur.buyD, buyP: cur.buyP, qty: sh, value: sh * c[last], ret: sh * c[last] / cur.cost - 1 } : null,
      stats: { final: fin.v, ret: fin.v / o.capital - 1, bh: fin.bh, bhRet: fin.bh / o.capital - 1,
               n: trades.length, wins: wins, winRate: trades.length ? wins / trades.length : null, mdd: mdd, mddBH: mddBH }
    };
  }

  var api = { sma: sma, runSim: runSim };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== "undefined" ? window : this);
