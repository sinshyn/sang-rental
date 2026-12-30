import { test } from "node:test";
import assert from "node:assert/strict";
import { findCurrentRental } from "../admin/sangrental-admin/app/(admin)/vehicle-tracking/current-rental.ts";

test("finds the booking for the requested vehicle across pages", async () => {
  const pages = [
    { items: [{ id: "other", physicalVehicleId: "other-vehicle" }], hasNext: true },
    { items: [{ id: "booking-1", physicalVehicleId: "VEHICLE-1" }], hasNext: false },
  ];
  assert.equal(await findCurrentRental("vehicle-1", async page => pages[page - 1]), "booking-1");
});

test("does not guess when there is no matching rental or more than one", async () => {
  assert.equal(await findCurrentRental("vehicle-1", async () => ({ items: [], hasNext: false })), null);
  await assert.rejects(findCurrentRental("vehicle-1", async () => ({ items: [{ id: "a", physicalVehicleId: "vehicle-1" }, { id: "b", physicalVehicleId: "vehicle-1" }], hasNext: false })), /Multiple active rentals/);
});

test("fails safely when rental data is unavailable or invalid", async () => {
  await assert.rejects(findCurrentRental("vehicle-1", async () => { throw new Error("forbidden"); }), /forbidden/);
  await assert.rejects(findCurrentRental("vehicle-1", async () => ({ items: [{ id: "a" }], hasNext: false })), /Invalid rental response/);
});
