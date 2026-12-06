// Vercel 서버리스 함수: /api/stock?symbol=005930&count=700
// 네이버 금융 차트 데이터(fchart)에서 국내 주식 일봉을 받아 JSON으로 돌려줍니다.
// 원본 형식: <item data="20260102|시가|고가|저가|종가|거래량" />
module.exports = async (req, res) => {
  const q = req.query || {};
  const symbol = /^\d{6}$/.test(String(q.symbol)) ? String(q.symbol) : "005930";
  const count = Math.min(Math.max(parseInt(q.count, 10) || 700, 1), 2000);

  try {
    const r = await fetch(
      `https://fchart.stock.naver.com/sise.nhn?symbol=${symbol}&timeframe=day&count=${count}&requestType=0`,
      { headers: { "User-Agent": "Mozilla/5.0", Accept: "*/*" } }
    );
    if (!r.ok) throw new Error("HTTP " + r.status);
    const text = await r.text();

    const data = [];
    const re = /<item data="(\d{8})\|(\d+)\|(\d+)\|(\d+)\|(\d+)\|(\d+)"/g;
    let m;
    while ((m = re.exec(text))) {
      data.push({
        d: `${m[1].slice(0, 4)}-${m[1].slice(4, 6)}-${m[1].slice(6, 8)}`,
        o: +m[2], h: +m[3], l: +m[4], c: +m[5], v: +m[6],
      });
    }
    if (!data.length) throw new Error("no_data");

    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).json({ symbol, source: "naver-fchart", data });
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "stock_fetch_failed", message: String(e.message || e) });
  }
};
