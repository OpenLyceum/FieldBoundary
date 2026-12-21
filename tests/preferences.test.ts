import { describe, expect, it } from "vitest";
import { FieldBoundaryPreferencesModel } from "../src/preferences/FieldBoundaryPreferencesModel.js";
import fieldBoundaryQueryParameters from "../src/preferences/fieldBoundaryQueryParameters.js";

describe("FieldBoundaryPreferencesModel", () => {
  it("starts from the query parameters and resets to them", () => {
    expect(fieldBoundaryQueryParameters.showEquations).toBe(true);
    expect(fieldBoundaryQueryParameters.showLimitingCaseCallouts).toBe(true);

    const preferences = new FieldBoundaryPreferencesModel();
    expect(preferences.showEquationsProperty.value).toBe(true);
    expect(preferences.showLimitingCaseCalloutsProperty.value).toBe(true);

    preferences.showEquationsProperty.value = false;
    preferences.showLimitingCaseCalloutsProperty.value = false;
    preferences.reset();
    expect(preferences.showEquationsProperty.value).toBe(true);
    expect(preferences.showLimitingCaseCalloutsProperty.value).toBe(true);
  });
});
