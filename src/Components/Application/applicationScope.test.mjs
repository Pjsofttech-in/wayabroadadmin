import test from "node:test";
import assert from "node:assert/strict";
import {
  loadScopedApplications,
  getAssignedStaffValue,
} from "./applicationScope.js";

test("staff loads the whole branch through getAllByBranch", async () => {
  const calls = [];
  const records = [{ id: 1, assignedStaffName: "Staff A" }];
  const result = await loadScopedApplications(
    { role: "staff", branchCode: "BR001", email: "staff@example.com" },
    {
      getAll: async () => {
        calls.push("all");
        return [];
      },
      getByBranch: async (branchCode) => {
        calls.push(branchCode);
        return records;
      },
    }
  );

  assert.deepEqual(calls, ["BR001"]);
  assert.deepEqual(result, records);
});

test("branch loads only its own branch", async () => {
  const calls = [];
  await loadScopedApplications(
    { role: "branch", branchCode: "BR002", email: "branch@example.com" },
    {
      getAll: async () => [],
      getByBranch: async (branchCode) => {
        calls.push(branchCode);
        return [];
      },
    }
  );

  assert.deepEqual(calls, ["BR002"]);
});

test("Assigned Staff uses assignedStaffName and email fallback", () => {
  assert.equal(
    getAssignedStaffValue({ assignedStaffName: "  Staff A  ", assignedStaffEmail: "a@example.com" }),
    "Staff A"
  );
  assert.equal(
    getAssignedStaffValue({ assignedStaffName: "", assignedStaffEmail: "a@example.com" }),
    "a@example.com"
  );
});
