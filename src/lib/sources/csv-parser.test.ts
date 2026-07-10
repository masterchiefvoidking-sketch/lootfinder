import { describe, it, expect } from "vitest";
import { parseCsv, CSV_TEMPLATE } from "@/lib/sources/csv-parser";

describe("parseCsv", () => {
  it("parses CSV with header row", () => {
    const result = parseCsv(CSV_TEMPLATE);
    expect(result.rows.length).toBe(2);
    expect(result.rows[0].title).toBe("SBA Microloan Program");
    expect(result.rows[0].category).toBe("LOANS");
    expect(result.rows[0].value).toBe(50000);
    expect(result.rows[1].category).toBe("TAX_CREDITS");
  });

  it("handles quoted fields with commas", () => {
    const csv = `title,category,source,url,value,deadline,location,eligibility,description
"Grant for small, local businesses",GRANTS,City,https://example.com,5000,,Local,Small biz,"Apply by mail, or online"`;
    const result = parseCsv(csv);
    expect(result.rows[0].title).toBe("Grant for small, local businesses");
    expect(result.rows[0].description).toContain("Apply by mail");
  });

  it("reports errors for missing title", () => {
    const csv = `title,category,source,url,value,deadline,location,eligibility,description
,GRANTS,Test,,100,,,,`;
    const result = parseCsv(csv);
    expect(result.rows.length).toBe(0);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("maps category aliases", () => {
    const csv = `title,category,source,url,value,deadline,location,eligibility,description
Test Grant,grant,Src,,0,,,,Desc`;
    const result = parseCsv(csv);
    expect(result.rows[0].category).toBe("GRANTS");
  });

  it("parses dollar values", () => {
    const csv = `title,category,source,url,value,deadline,location,eligibility,description
Deal,REBATES,,,"$1,500.00",,,,`;
    const result = parseCsv(csv);
    expect(result.rows[0].value).toBe(1500);
  });
});
