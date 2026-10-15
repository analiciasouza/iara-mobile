import {
	compareInstants,
	isSameLocalDay,
	isWithinUtcWindow,
	localDayAndMonth,
	localLongDate,
	localShortDate,
	localShortTime,
	localToday,
	relativeDayLabel,
	relativeShortDateTime,
	shortTime,
	shortTimeRange,
	toLocal,
	toUtcIso,
	toUtcWindow,
	withLocalTime,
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
		jest.useRealTimers();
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

	describe("localToday", () => {
		it("is the current day of the given time zone, at midnight", () => {
			// 21 de março, 1h30 UTC: ainda 20 de março, 22h30, em Maceió.
			jest.useFakeTimers({ now: new Date("2026-03-21T01:30:00Z") });

			expect(wallClockFields(localToday(MACEIO))).toEqual({
				year: 2026,
				monthIndex: 2,
				day: 20,
				hours: 0,
				minutes: 0,
			});
		});

		it("is already the next day where the time zone is ahead of UTC", () => {
			jest.useFakeTimers({ now: new Date("2026-03-20T16:00:00Z") });

			expect(wallClockFields(localToday(TOKYO))).toMatchObject({
				monthIndex: 2,
				day: 21,
				hours: 0,
			});
		});

		it("uses the time zone of the device when none is given", () => {
			jest.useFakeTimers({ now: new Date("2026-03-20T16:00:00Z") });
			mockDeviceTimeZone(TOKYO);

			expect(localToday()).toEqual(localToday(TOKYO));
		});
	});

	describe("isSameLocalDay", () => {
		it("accepts two moments of the same wall clock day", () => {
			expect(
				isSameLocalDay(
					wallClock(2026, 8, 14, 0, 0),
					wallClock(2026, 8, 14, 23, 59),
				),
			).toBe(true);
		});

		it("rejects the last minute of a day and the first of the next", () => {
			expect(
				isSameLocalDay(
					wallClock(2026, 8, 14, 23, 59),
					wallClock(2026, 8, 15, 0, 0),
				),
			).toBe(false);
		});

		it("rejects the same day of another year", () => {
			expect(
				isSameLocalDay(wallClock(2026, 8, 14), wallClock(2027, 8, 14)),
			).toBe(false);
		});
	});

	describe("localLongDate", () => {
		it("writes the month in full, in Portuguese, as the date selector shows", () => {
			expect(localLongDate(wallClock(2026, 8, 14))).toBe(
				"14 de setembro de 2026",
			);
		});

		it("does not pad the day", () => {
			expect(localLongDate(wallClock(2026, 2, 5, 23, 59))).toBe(
				"5 de março de 2026",
			);
		});
	});

	describe("localDayAndMonth", () => {
		it("writes day and month in full, without the year", () => {
			expect(localDayAndMonth(wallClock(2026, 8, 14, 10, 0))).toBe(
				"14 de setembro",
			);
			expect(localDayAndMonth(wallClock(2026, 3, 1))).toBe("1 de abril");
		});
	});

	describe("relativeDayLabel", () => {
		// 20 de março de 2026, sexta-feira, 12h em Maceió.
		const NOON_IN_MACEIO = new Date("2026-03-20T15:00:00Z");

		it("names today", () => {
			jest.useFakeTimers({ now: NOON_IN_MACEIO });

			expect(relativeDayLabel("2026-03-20T10:30:00Z", MACEIO)).toBe(
				"Hoje, 20 de março",
			);
		});

		it("names tomorrow", () => {
			jest.useFakeTimers({ now: NOON_IN_MACEIO });

			expect(relativeDayLabel("2026-03-21T10:30:00Z", MACEIO)).toBe(
				"Amanhã, 21 de março",
			);
		});

		it("keeps an evening lesson on today even when UTC is already tomorrow", () => {
			jest.useFakeTimers({ now: NOON_IN_MACEIO });

			// 22h de 20 de março em Maceió é 1h de 21 de março em UTC.
			expect(relativeDayLabel("2026-03-21T01:00:00Z", MACEIO)).toBe(
				"Hoje, 20 de março",
			);
		});

		it("counts the day in the given time zone, not in UTC", () => {
			jest.useFakeTimers({ now: NOON_IN_MACEIO });

			// Em Tóquio já é 21 de março: a aula das 10h30 UTC do dia 21 é hoje.
			expect(relativeDayLabel("2026-03-21T10:30:00Z", TOKYO)).toBe(
				"Hoje, 21 de março",
			);
		});

		it("names the weekday, capitalized, on any other day", () => {
			jest.useFakeTimers({ now: NOON_IN_MACEIO });

			expect(relativeDayLabel("2026-09-14T10:30:00Z", MACEIO)).toBe(
				"Segunda-feira, 14 de setembro",
			);
			expect(relativeDayLabel("2026-03-22T10:30:00Z", MACEIO)).toBe(
				"Domingo, 22 de março",
			);
			expect(relativeDayLabel("2026-03-28T10:30:00Z", MACEIO)).toBe(
				"Sábado, 28 de março",
			);
		});

		it("names the weekday of yesterday, which has no word of its own", () => {
			jest.useFakeTimers({ now: NOON_IN_MACEIO });

			expect(relativeDayLabel("2026-03-19T10:30:00Z", MACEIO)).toBe(
				"Quinta-feira, 19 de março",
			);
		});

		it("names tomorrow across the end of the month", () => {
			jest.useFakeTimers({ now: new Date("2026-03-31T15:00:00Z") });

			expect(relativeDayLabel("2026-04-01T10:30:00Z", MACEIO)).toBe(
				"Amanhã, 1 de abril",
			);
		});

		it("uses the time zone of the device when none is given", () => {
			jest.useFakeTimers({ now: NOON_IN_MACEIO });
			mockDeviceTimeZone(TOKYO);

			expect(relativeDayLabel("2026-03-21T10:30:00Z")).toBe(
				"Hoje, 21 de março",
			);
		});
	});

	describe("relativeShortDateTime", () => {
		// 20 de março de 2026, sexta-feira, 12h em Maceió.
		const NOON_IN_MACEIO = new Date("2026-03-20T15:00:00Z");

		it("names today, with the local time", () => {
			jest.useFakeTimers({ now: NOON_IN_MACEIO });

			expect(relativeShortDateTime("2026-03-20T13:00:00Z", MACEIO)).toBe(
				"Hoje, 10:00",
			);
		});

		it("names tomorrow, with the local time", () => {
			jest.useFakeTimers({ now: NOON_IN_MACEIO });

			expect(relativeShortDateTime("2026-03-21T12:00:00Z", MACEIO)).toBe(
				"Amanhã, 09:00",
			);
		});

		it("keeps an evening activity on today even when UTC is already tomorrow", () => {
			jest.useFakeTimers({ now: NOON_IN_MACEIO });

			expect(relativeShortDateTime("2026-03-21T01:00:00Z", MACEIO)).toBe(
				"Hoje, 22:00",
			);
		});

		it("shows the short date on any other day, before or after", () => {
			jest.useFakeTimers({ now: NOON_IN_MACEIO });

			expect(relativeShortDateTime("2026-03-19T13:00:00Z", MACEIO)).toBe(
				"19/03/2026, 10:00",
			);
			expect(relativeShortDateTime("2026-09-24T13:00:00Z", MACEIO)).toBe(
				"24/09/2026, 10:00",
			);
		});

		it("uses the time zone of the device when none is given", () => {
			jest.useFakeTimers({ now: NOON_IN_MACEIO });
			mockDeviceTimeZone(TOKYO);

			// 10h30 UTC de 21 de março é 19h30 do mesmo dia em Tóquio, onde já é dia 21.
			expect(relativeShortDateTime("2026-03-21T10:30:00Z")).toBe("Hoje, 19:30");
		});
	});

	describe("shortTimeRange", () => {
		it("joins start and end in the given time zone, as the lesson card shows", () => {
			expect(
				shortTimeRange("2026-03-20T10:30:00Z", "2026-03-20T12:10:00Z", MACEIO),
			).toBe("07:30 - 09:10");
		});

		it("uses the time zone of the device when none is given", () => {
			mockDeviceTimeZone(TOKYO);

			expect(
				shortTimeRange("2026-03-20T10:30:00Z", "2026-03-20T12:10:00Z"),
			).toBe("19:30 - 21:10");
		});
	});

	describe("withLocalTime", () => {
		it("takes the day from the first date and the time from the second", () => {
			const lessonStart = withLocalTime(
				wallClock(2026, 2, 20, 15, 45),
				wallClock(2026, 9, 13, 7, 30),
			);

			expect(wallClockFields(lessonStart)).toEqual({
				year: 2026,
				monthIndex: 2,
				day: 20,
				hours: 7,
				minutes: 30,
			});
		});

		it("drops seconds and milliseconds of both dates", () => {
			const lessonStart = withLocalTime(
				new Date(2026, 2, 20, 15, 45, 12, 345),
				new Date(2026, 9, 13, 7, 30, 59, 999),
			);

			expect(lessonStart.getSeconds()).toBe(0);
			expect(lessonStart.getMilliseconds()).toBe(0);
		});

		it("does not change the given dates", () => {
			const day = wallClock(2026, 2, 20, 15, 45);
			const time = wallClock(2026, 9, 13, 7, 30);

			withLocalTime(day, time);

			expect(day).toEqual(wallClock(2026, 2, 20, 15, 45));
			expect(time).toEqual(wallClock(2026, 9, 13, 7, 30));
		});

		it("gives the UTC instant of the lesson when sent through toUtcIso", () => {
			const lessonStart = withLocalTime(
				wallClock(2026, 2, 20),
				wallClock(2026, 9, 13, 22, 30),
			);

			expect(toUtcIso(lessonStart, MACEIO)).toBe("2026-03-21T01:30:00.000Z");
		});
	});

	describe("compareInstants", () => {
		it("puts the earlier instant first", () => {
			expect(
				compareInstants("2026-03-20T10:30:00Z", "2026-03-20T12:10:00Z"),
			).toBeLessThan(0);
			expect(
				compareInstants("2026-03-20T12:10:00Z", "2026-03-20T10:30:00Z"),
			).toBeGreaterThan(0);
		});

		it("compares the instant, not the text: an offset does not change the order", () => {
			expect(
				compareInstants("2026-03-20T07:30:00-03:00", "2026-03-20T10:30:00Z"),
			).toBe(0);
			expect(
				compareInstants("2026-03-20T09:00:00-03:00", "2026-03-20T10:30:00Z"),
			).toBeGreaterThan(0);
		});

		it("fails on a text that is not a date instead of sorting it anywhere", () => {
			expect(() => compareInstants("not-a-date", LESSON_START_UTC)).toThrow(
				RangeError,
			);
		});
	});

	describe("isWithinUtcWindow", () => {
		const day = wallClock(2026, 2, 20);
		const dayInMaceio = toUtcWindow(day, day, MACEIO);

		it("accepts an instant inside the day", () => {
			expect(isWithinUtcWindow("2026-03-20T10:30:00Z", dayInMaceio)).toBe(true);
		});

		it("accepts both limits of the window", () => {
			expect(isWithinUtcWindow("2026-03-20T03:00:00.000Z", dayInMaceio)).toBe(
				true,
			);
			expect(isWithinUtcWindow("2026-03-21T02:59:59.999Z", dayInMaceio)).toBe(
				true,
			);
		});

		it("rejects the millisecond before and the one after the day", () => {
			expect(isWithinUtcWindow("2026-03-20T02:59:59.999Z", dayInMaceio)).toBe(
				false,
			);
			expect(isWithinUtcWindow("2026-03-21T03:00:00.000Z", dayInMaceio)).toBe(
				false,
			);
		});

		it("keeps the late lesson on the local day even when UTC is already the next day", () => {
			expect(isWithinUtcWindow("2026-03-21T01:00:00Z", dayInMaceio)).toBe(true);
		});

		it("reads an instant written with an offset", () => {
			expect(isWithinUtcWindow("2026-03-20T23:30:00-03:00", dayInMaceio)).toBe(
				true,
			);
			expect(isWithinUtcWindow("2026-03-21T00:30:00-03:00", dayInMaceio)).toBe(
				false,
			);
		});

		it("fails on a text that is not a date", () => {
			expect(() => isWithinUtcWindow("not-a-date", dayInMaceio)).toThrow(
				RangeError,
			);
		});
	});
});
