# Business Dashboards

Route: `/business`

## Sections

| Section | Data source |
|---------|-------------|
| Money Available | Command center stats + financial truth |
| Contracts Closing Soon | Opportunities with deadlines ≤ 30 days |
| Supplier Promotions | `VendorPromotion` (active) |
| Rebates & Incentives | Ranked `BUSINESS_WEALTH` opportunities |
| Equipment Deals | `TOOLS_EQUIPMENT`, `VEHICLES_TRAILERS`, `AUCTIONS` |
| Fleet Savings | Fleet-related categories |
| Business Health | Success rate, legendary count, expiring |
| Upcoming Deadlines | `BusinessCalendarEntry` |
| Opportunity Bundles | `OpportunityBundle` with item counts |
| Playbooks | `BusinessPlaybook` catalog |
| Opportunity Domains | `BUSINESS_DOMAINS` registry |

## Field Capture (Mobile)

Quick actions for rebate flyers, equipment listings, bid notices, voice notes, receipts. Optional `createOpportunity` syncs into canonical pipeline.

## Calendar

`syncCalendarFromOpportunities()` creates `APPLICATION_DEADLINE` entries from opportunity deadlines (deduplicated).

## Command Palette

Registered as "Business Wealth" in `APP_PAGES` and `COMMAND_ACTIONS`.
