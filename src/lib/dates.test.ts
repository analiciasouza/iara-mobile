import {
	localShortDate,
	localShortTime,
	shortTime,
	toLocal,
	toUtcIso,
	toUtcWindow,
} from "./dates";

const MACEIO = "America/Maceio";
const SAO_PAULO = "America/Sao_Paulo";
const TOKYO = "Asia/Tokyo";
const NEW_YORK = "America/New_York";

// 6 de outubro de 2026, 17h UTC: 14h em Maceió (UTC-3) e 2h do dia 7 em Tóquio (UTC+9).
const LESSON_START_UTC = "2026-10-06T17:00:00Z";

// Campos do relógio local, sem fuso: é assim que a data sai de um seletor de data e hora.
function wallClock(
	year: number,
	monthIndex: number,
	day: number,
	hours = 0,
	minutes = 0,
): Date {
	return new Date(year, monthIndex, day, hours, minutes);
}

function wallClockFields(date: Date) {
	return {
		year: date.getFullYear(),
		monthIndex: date.getMonth(),
		day: date.getDate(),
		hours: date.getHours(),
		minutes: date.getMinutes(),
	};
}

function mockDeviceTimeZone(timeZone: string) {
	const realResolvedOptions = Intl.DateTimeFormat.prototype.resolvedOptions;
	jest
		.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions")
		.mockImplementation(function (this: Intl.DateTimeFormat) {
			return { ...realResolvedOptions.call(this), timeZone };
		});
}

describe("dates", () => {
	afterEach(() => {
		jest.restoreAllMocks();
	});

	describe("toLocal", () => {
		it("returns the wall clock of the given time zone", () => {
			expect(wallClockFields(toLocal(LESSON_START_UTC, MACEIO))).toEqual({
				year: 2026,
				monthIndex: 9,
				day: 6,
				hours: 14,
				minutes: 0,
			});
		});

		it("moves to the next day when the time zone is ahead of UTC", () => {
			expect(wallClockFields(toLocal(LESSON_START_UTC, TOKYO))).toEqual({
				year: 2026,
				monthIndex: 9,
				day: 7,
				hours: 2,
				minutes: 0,
			});
		});

		it("moves to the previous day when the time zone is behind UTC", () => {
			const local = toLocal("2026-10-06T01:30:00Z", MACEIO);

			expect(wallClockFields(local)).toEqual({
				year: 2026,
				monthIndex: 9,
				day: 5,
				hours: 22,
				minutes: 30,
			});
		});

		it("reads an ISO date with offset as the same instant", () => {
			const fromOffset = toLocal("2026-10-06T14:00:00-03:00", TOKYO);

			expect(fromOffset).toEqual(toLocal(LESSON_START_UTC, TOKYO));
		});

		it("uses the time zone of the device when none is given", () => {
			mockDeviceTimeZone(TOKYO);

			expect(toLocal(LESSON_START_UTC)).toEqual(
				toLocal(LESSON_START_UTC, TOKYO),
			);
		});
	});

	describe("shortTime", () => {
		it("formats hours and minutes in the given time zone", () => {
			expect(shortTime(LESSON_START_UTC, MACEIO)).toBe("14:00");
		});

		it("uses the 24-hour clock with leading zeros", () => {
			expect(shortTime("2026-10-06T10:05:00Z", MACEIO)).toBe("07:05");
			expect(shortTime("2026-10-06T02:45:00Z", MACEIO)).toBe("23:45");
		});

		it("follows daylight saving time of the time zone", () => {
			expect(shortTime("2026-01-15T17:00:00Z", NEW_YORK)).toBe("12:00");
			expect(shortTime("2026-07-15T17:00:00Z", NEW_YORK)).toBe("13:00");
		});

		it("uses the time zone of the device when none is given", () => {
			mockDeviceTimeZone(TOKYO);

			expect(shortTime(LESSON_START_UTC)).toBe("02:00");
		});

		it("fails on a text that is not a date instead of showing a wrong time", () => {
			expect(() => shortTime("not-a-date", MACEIO)).toThrow(RangeError);
		});
	});

	describe("localShortDate", () => {
		it("formats day, month and year of the wall clock, as the form fields show", () => {
			expect(localShortDate(wallClock(2026, 8, 24, 10, 0))).toBe("24/09/2026");
		});

		it("pads day and month with leading zeros", () => {
			expect(localShortDate(wallClock(2026, 0, 5))).toBe("05/01/2026");
		});

		it("keeps the day of the wall clock at the edges of the day", () => {
			expect(localShortDate(wallClock(2026, 11, 31, 23, 59))).toBe(
				"31/12/2026",
			);
			expect(localShortDate(wallClock(2027, 0, 1, 0, 0))).toBe("01/01/2027");
		});

		it("formats the local day of an instant converted by toLocal", () => {
			expect(localShortDate(toLocal(LESSON_START_UTC, TOKYO))).toBe(
				"07/10/2026",
			);
		});
	});

	describe("localShortTime", () => {
		it("formats hours and minutes of the wall clock", () => {
			expect(localShortTime(wallClock(2026, 8, 24, 10, 0))).toBe("10:00");
		});

		it("uses the 24-hour clock with leading zeros", () => {
			expect(localShortTime(wallClock(2026, 8, 24, 7, 5))).toBe("07:05");
			expect(localShortTime(wallClock(2026, 8, 24, 23, 45))).toBe("23:45");
			expect(localShortTime(wallClock(2026, 8, 24, 0, 0))).toBe("00:00");
		});

		it("agrees with shortTime for an instant converted by toLocal", () => {
			expect(localShortTime(toLocal(LESSON_START_UTC, MACEIO))).toBe(
				shortTime(LESSON_START_UTC, MACEIO),
			);
		});
	});

	describe("toUtcIso", () => {
		it("converts the wall clock of the given time zone to UTC", () => {
			expect(toUtcIso(wallClock(2026, 9, 6, 14, 0), MACEIO)).toBe(
				"2026-10-06T17:00:00.000Z",
			);
		});

		it("moves to the next UTC day when the local evening crosses midnight in UTC", () => {
			expect(toUtcIso(wallClock(2026, 9, 6, 22, 30), MACEIO)).toBe(
				"2026-10-07T01:30:00.000Z",
			);
		});

		it("moves to the previous UTC day when the time zone is ahead of UTC", () => {
			expect(toUtcIso(wallClock(2026, 9, 7, 2, 0), TOKYO)).toBe(
				"2026-10-06T17:00:00.000Z",
			);
		});

		it("is the inverse of toLocal", () => {
			const local = toLocal(LESSON_START_UTC, SAO_PAULO);

			expect(toUtcIso(local, SAO_PAULO)).toBe("2026-10-06T17:00:00.000Z");
		});

		it("uses the time zone of the device when none is given", () => {
			mockDeviceTimeZone(TOKYO);

			expect(toUtcIso(wallClock(2026, 9, 7, 2, 0))).toBe(
				"2026-10-06T17:00:00.000Z",
			);
		});
	});

	describe("toUtcWindow", () => {
		it("covers a single local day from its first to its last millisecond", () => {
			const day = wallClock(2026, 9, 6, 14, 0);

			expect(toUtcWindow(day, day, MACEIO)).toEqual({
				startsAfter: "2026-10-06T03:00:00.000Z",
				startsBefore: "2026-10-07T02:59:59.999Z",
			});
		});

		it("covers a week from the first day to the end of the last day", () => {
			const window = toUtcWindow(
				wallClock(2026, 9, 4),
				wallClock(2026, 9, 10),
				MACEIO,
			);

			expect(window).toEqual({
				startsAfter: "2026-10-04T03:00:00.000Z",
				startsBefore: "2026-10-11T02:59:59.999Z",
			});
		});

		it("starts on the previous UTC day when the time zone is ahead of UTC", () => {
			const day = wallClock(2026, 9, 7);

			expect(toUtcWindow(day, day, TOKYO)).toEqual({
				startsAfter: "2026-10-06T15:00:00.000Z",
				startsBefore: "2026-10-07T14:59:59.999Z",
			});
		});

		it("has 23 hours on the day daylight saving time starts", () => {
			const day = wallClock(2026, 2, 8);

			expect(toUtcWindow(day, day, NEW_YORK)).toEqual({
				startsAfter: "2026-03-08T05:00:00.000Z",
				startsBefore: "2026-03-09T03:59:59.999Z",
			});
		});

		it("uses the time zone of the device when none is given", () => {
			mockDeviceTimeZone(TOKYO);
			const day = wallClock(2026, 9, 7);

			expect(toUtcWindow(day, day)).toEqual(toUtcWindow(day, day, TOKYO));
		});
	});
});
