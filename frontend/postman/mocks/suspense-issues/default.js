// Local fixtures derived from transport-frontend's SuspenseIssueService.
// Deliberately synthetic; not evidence of the live server's responses.
const http = require("http");
const company = { id: 1, nameEn: "Accounts Company" };
const sector = { id: 2, name: "Head Office" };
const employee = { employeeId: 4, employeeName: "Office Employee" };
const seed = [1, 2].map((id) => ({
  id,
  company,
  sector,
  employee,
  voucher_number: `V-${id}`,
  company_id: 1,
  sector_id: 2,
  employee_id: 4,
  issue_date: "2026-10-28",
  advance_amount: id * 2000,
  payment_method: "cash",
  bank: { id: 5, name: "Cash" },
  account_head: 9,
  purpose: "Breakdown",
  status: "pending",
}));
http
  .createServer(async (req, res) => {
    const bodyPromise = readBody(req);
    const url = new URL(req.url, "http://mock");
    const path = url.pathname.replace(/^\/api\/v2/, "");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Authorization,Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
    const send = (status, body) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(body));
    };
    if (req.method === "OPTIONS") return send(204, {});
    const body = await bodyPromise;
    const rows = (await pm.state.get("suspense-issues:rows")) || seed;
    const settlementSeed = {
      id: 10,
      company,
      sector,
      employee,
      company_id: "1",
      sector_id: "2",
      employee_id: "4",
      status: "pending",
      settlement_date: "2026-10-29",
      advance_amount: 6000,
      expense_total: 500,
      fuel_total: 0,
      used_total: 500,
      payable_amount: 5500,
      cash_paid_to_employee: 0,
      employee_payable_carried: 0,
      employee_due_carried: 0,
      suspense: rows,
      expense: [
        {
          id: 11,
          amount: 500,
          date: "2026-10-29",
          expense_head_id: 3,
          payment_method: "cash",
        },
      ],
      fuel_details: [],
    };
    const settlements = (await pm.state.get("suspense-issues:settlements")) || [
      settlementSeed,
    ];
    if (path === "/__reset") {
      await pm.state.set("suspense-issues:rows", seed);
      await pm.state.set("suspense-issues:settlements", [settlementSeed]);
      return send(200, { success: true });
    }
    if (path === "/get-com-list")
      return send(200, { data: [{ id: 1, nameEn: "Accounts Company" }] });
    if (path === "/getsectorlisturl")
      return send(200, { data: [{ id: 2, name: "Head Office" }] });
    if (path === "/suspense-settlements" && req.method === "GET") {
      const filters = { company_id: "1", sector_id: "2", employee_id: "4" };
      const matches = Object.entries(filters).every(
        ([key, value]) =>
          !url.searchParams.get(key) ||
          url.searchParams.get(key).split(",").includes(value),
      );
      return send(200, {
        data: matches ? settlements : [],
        meta: {
          total: matches ? 1 : 0,
          current_page: Number(url.searchParams.get("page") || 1),
          per_page: Number(url.searchParams.get("limit") || 50),
        },
      });
    }
    if (path === "/suspense-issues/search")
      return send(200, {
        data: rows.filter((row) =>
          ["company_id", "sector_id", "employee_id"].every(
            (key) =>
              !url.searchParams.get(key) ||
              String(row[key]) === url.searchParams.get(key),
          ),
        ),
      });
    if (path === "/expenses")
      return send(200, { data: settlementSeed.expense });
    if (path === "/fuel-details-only") return send(200, { data: [] });
    if (path === "/get-all-expense-names")
      return send(200, { data: [{ id: 3, name: "Office expense" }] });
    const settlementMatch = path.match(
      /^\/suspense-settlements(?:\/(\d+))?(\/status)?$/,
    );
    if (settlementMatch) {
      const record = settlements.find(
        (row) => row.id === Number(settlementMatch[1]),
      );
      if (settlementMatch[1] && !record)
        return send(404, { message: "Settlement not found" });
      if (req.method === "GET") return send(200, { data: record });
      if (req.method === "DELETE") {
        await pm.state.set(
          "suspense-issues:settlements",
          settlements.filter((row) => row.id !== record.id),
        );
        return send(200, { success: true });
      }
      if (req.method === "POST") {
        if (
          !settlementMatch[2] &&
          (!body.company_id || !body.sector_id || !body.employee_id)
        )
          return send(422, {
            success: false,
            message: "Select Company, Sector and Employee",
          });
        const saved = {
          ...(record || settlementSeed),
          ...body,
          id:
            record?.id || Math.max(0, ...settlements.map((row) => row.id)) + 1,
        };
        await pm.state.set(
          "suspense-issues:settlements",
          record
            ? settlements.map((row) => (row.id === record.id ? saved : row))
            : [...settlements, saved],
        );
        return send(record ? 200 : 201, { success: true, data: saved });
      }
    }
    if (path === "/sales-employees-flat")
      return send(200, {
        data: [
          {
            ...employee,
            departmentName: "Accounts",
            has_ledger: 1,
            ledger_id: 9,
            current_balance: 6000,
          },
        ],
      });
    if (path === "/get-bank-list")
      return send(200, {
        data: [{ id: 5, name: "Cash", code: "1001" }],
      });
    if (path === "/suspense-issues" && req.method === "GET") {
      if (url.searchParams.get("status") === "declined")
        return send(503, { message: "Simulated upstream failure" });
      const filtered = rows.filter((row) =>
        ["company_id", "sector_id", "employee_id"].every(
          (key) =>
            !url.searchParams.get(key) ||
            url.searchParams.get(key).split(",").includes(String(row[key])),
        ),
      );
      return send(200, {
        data: filtered,
        meta: {
          total: [filtered.length],
          current_page: [Number(url.searchParams.get("page") || 1)],
          per_page: [Number(url.searchParams.get("limit") || 50)],
          totalAdvanceAmount: [
            filtered.reduce((sum, row) => sum + Number(row.advance_amount), 0),
          ],
          totalStatus: {
            pending: filtered.filter((row) => row.status === "pending").length,
          },
        },
      });
    }
    const match = path.match(/^\/suspense-issues\/(\d+)(\/status)?$/);
    if (match) {
      const row = rows.find((row) => row.id === Number(match[1]));
      if (!row) return send(404, { message: "Suspense issue not found" });
      if (req.method === "GET") return send(200, { data: row });
      if (req.method === "DELETE") {
        await pm.state.set(
          "suspense-issues:rows",
          rows.filter((item) => item.id !== row.id),
        );
        return send(200, { success: true });
      }
      if (req.method === "POST") {
        if (!match[2] && !validIssuePayload(body))
          return send(422, {
            success: false,
            message: "Invalid issue payload",
          });
        if (
          !body ||
          (match[2] &&
            !["pending", "approved", "declined"].includes(body.status))
        )
          return send(422, {
            success: false,
            message: "Invalid status payload",
          });
        Object.assign(row, body);
        await pm.state.set("suspense-issues:rows", rows);
        return send(200, { success: true, data: row });
      }
    }
    if (path === "/suspense-issues" && req.method === "POST") {
      if (!validIssuePayload(body))
        return send(422, { success: false, message: "Invalid issue payload" });
      const row = {
        ...seed[0],
        ...body,
        id: Math.max(0, ...rows.map((row) => row.id)) + 1,
      };
      rows.push(row);
      await pm.state.set("suspense-issues:rows", rows);
      return send(201, { success: true, data: row });
    }
    return send(501, { message: `Unmodeled endpoint: ${req.method} ${path}` });
  })
  .listen(process.env.PORT || 4500);

// Create/Edit contract supplied by the user. Status and Settlement contracts remain separate.
function validIssuePayload(body) {
  const allowed = [
    "company_id",
    "sector_id",
    "sales_employee_id",
    "issue_date",
    "requested_amount",
    "payment_method",
    "payment_head_id",
    "payment_reference",
    "purpose",
    "note",
  ];
  return (
    body &&
    Object.keys(body).every((key) => allowed.includes(key)) &&
    [
      "company_id",
      "sector_id",
      "sales_employee_id",
      "issue_date",
      "payment_method",
      "payment_head_id",
    ].every((key) => Boolean(body[key])) &&
    Number.isFinite(Number(body.requested_amount)) &&
    Number(body.requested_amount) > 0
  );
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        return resolve(JSON.parse(raw || "{}"));
      } catch {}
      const fields = {};
      for (const match of raw.matchAll(
        /name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n--/g,
      ))
        fields[match[1]] = match[2];
      resolve(fields);
    });
  });
}
