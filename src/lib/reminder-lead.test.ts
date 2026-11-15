import {
	DEFAULT_REMINDER_LEAD_MINUTES,
	isReminderLeadMinutes,
	REMINDER_LEAD_OPTIONS,
	reminderLeadLabel,
} from "./reminder-lead";

describe("reminderLeadLabel", () => {
	it.each([
		[30, "30 minutos antes"],
		[60, "1 hora antes"],
		[1440, "1 dia antes"],
		[4320, "3 dias antes"],
		[10080, "7 dias antes"],
	] as const)("describes %i minutes as %s", (leadMinutes, label) => {
		expect(reminderLeadLabel(leadMinutes)).toBe(label);
	});
});

describe("REMINDER_LEAD_OPTIONS", () => {
	it("lists every lead the API accepts, from the shortest to the longest", () => {
		expect(REMINDER_LEAD_OPTIONS).toEqual([
			{ value: 30, label: "30 minutos antes" },
			{ value: 60, label: "1 hora antes" },
			{ value: 1440, label: "1 dia antes" },
			{ value: 4320, label: "3 dias antes" },
			{ value: 10080, label: "7 dias antes" },
		]);
	});
});

describe("DEFAULT_REMINDER_LEAD_MINUTES", () => {
	it("is 30 minutes, the backend default", () => {
		expect(DEFAULT_REMINDER_LEAD_MINUTES).toBe(30);
	});
});

describe("isReminderLeadMinutes", () => {
	it.each([30, 60, 1440, 4320, 10080])("accepts %i", (value) => {
		expect(isReminderLeadMinutes(value)).toBe(true);
	});

	it.each([0, 45, -30, 30.5, "30", null, undefined, "toString"])(
		"rejects %p",
		(value) => {
			expect(isReminderLeadMinutes(value)).toBe(false);
		},
	);
});
