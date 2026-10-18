import { validDate } from "../teamData";
import { FormFailure, type Errors } from "../report-editor/editorData";

export type OccupantInput = { name: string; start: string; end: string };
export type HotelRoomInput = {
  key: string;
  mode: "new" | "existing";
  rentalId: string;
  hotel: string;
  number: string;
  beds: string;
  capacity: string;
  rentalStart: string;
  rentalEnd: string;
  people: string;
  occupants: OccupantInput[];
};
export type HotelDraft = {
  date: string;
  notes: string;
  rooms: HotelRoomInput[];
};
export const newOccupant = (): OccupantInput => ({
  name: "",
  start: "",
  end: "",
});
export const newHotelRoom = (): HotelRoomInput => ({
  key: crypto.randomUUID(),
  mode: "new",
  rentalId: "",
  hotel: "",
  number: "",
  beds: "",
  capacity: "",
  rentalStart: "",
  rentalEnd: "",
  people: "",
  occupants: [],
});
export const newHotelDraft = (): HotelDraft => ({
  date: "",
  notes: "",
  rooms: [newHotelRoom()],
});
export function hotelRoomHasInput(room: HotelRoomInput): boolean {
  return (
    [
      room.rentalId,
      room.hotel,
      room.number,
      room.beds,
      room.capacity,
      room.rentalStart,
      room.rentalEnd,
      room.people,
    ].some((value) => value.trim() !== "") ||
    room.occupants.some((person) =>
      [person.name, person.start, person.end].some(
        (value) => value.trim() !== "",
      ),
    )
  );
}
export function hotelInput(draft: HotelDraft, requestId: string) {
  const errors: Errors = {};
  const text = (value: string, path: string, max: number) => {
    const clean = value.trim();
    if (!clean || [...clean].length > max)
      errors[path] = `Wajib diisi, maksimal ${max} karakter.`;
    return clean;
  };
  const integer = (value: string, path: string, max: number) => {
    const n = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(n) || n < 1 || n > max)
      errors[path] = `Isi bilangan bulat 1–${max}.`;
    return n;
  };
  const date = (value: string, path: string) => {
    if (!validDate(value)) errors[path] = "Isi tanggal kalender yang valid.";
    return value;
  };
  date(draft.date, "report_date");
  if (draft.notes.length > 2000)
    errors.notes = "Catatan maksimal 2000 karakter.";
  const seen = new Set<string>();
  const rooms = draft.rooms.map((room, i) => {
    const p = `rooms.${i}`,
      people = integer(room.people, `${p}.people`, 200);
    if (room.occupants.length !== people)
      errors[`${p}.people`] =
        "Jumlah nama harus sesuai jumlah penghuni baru, bukan kasur.";
    const occupants = room.occupants.map((s, n) => {
      const path = `${p}.occupants.${n}`;
      const start = date(s.start, `${path}.start_date`);
      if (s.end) {
        date(s.end, `${path}.end_date`);
        if (s.end < start)
          errors[`${path}.end_date`] =
            "Akhir stay tidak boleh sebelum mulai stay.";
      }
      return {
        name: text(s.name, `${path}.name`, 150),
        start_date: start,
        ...(s.end ? { end_date: s.end } : {}),
      };
    });
    if (room.mode === "existing") {
      const rental_id = integer(
        room.rentalId,
        `${p}.rental_id`,
        Number.MAX_SAFE_INTEGER,
      );
      if (seen.has(room.rentalId))
        errors[`${p}.rental_id`] =
          "Periode kamar sudah dipilih pada laporan ini.";
      seen.add(room.rentalId);
      return { rental_id, people, occupants };
    }
    const start = date(room.rentalStart, `${p}.rental_start_date`),
      end = date(room.rentalEnd, `${p}.rental_end_date`);
    if (end < start)
      errors[`${p}.rental_end_date`] =
        "Akhir sewa tidak boleh sebelum mulai sewa.";
    return {
      hotel: text(room.hotel, `${p}.hotel`, 150),
      number: text(room.number, `${p}.number`, 50),
      beds: integer(room.beds, `${p}.beds`, 1000000),
      occupant_capacity: integer(
        room.capacity,
        `${p}.occupant_capacity`,
        1000000,
      ),
      rental_start_date: start,
      rental_end_date: end,
      people,
      occupants,
    };
  });
  if (draft.rooms.length < 1 || draft.rooms.length > 100)
    errors.rooms = "Isi 1–100 kamar.";
  if (Object.keys(errors).length) throw new FormFailure(errors);
  return {
    request_id: requestId,
    report_date: draft.date,
    notes: draft.notes.trim(),
    rooms,
  };
}

export type HotelRental = {
  id: number;
  room_id: number;
  hotel: string;
  number: string;
  start_date: string;
  end_date: string;
  days_remaining: number;
  occupant_count: number;
  available_places: number | null;
  occupant_capacity: number | null;
};
export type HotelStay = {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  days_remaining: number;
};
function object(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Data Hotel tidak valid.");
  return value as Record<string, unknown>;
}
function string(value: unknown) {
  if (typeof value !== "string") throw new Error("Data Hotel tidak lengkap.");
  return value;
}
function number(value: unknown) {
  if (typeof value !== "number" || !Number.isSafeInteger(value))
    throw new Error("Angka Hotel tidak valid.");
  return value;
}
function day(value: unknown) {
  const date = string(value);
  if (!validDate(date)) throw new Error("Tanggal Hotel tidak valid.");
  return date;
}
export function readRental(input: unknown): HotelRental {
  const d = object(input);
  return {
    id: number(d.id),
    room_id: number(d.room_id),
    hotel: string(d.hotel),
    number: string(d.number),
    start_date: day(d.start_date),
    end_date: day(d.end_date),
    days_remaining: number(d.days_remaining),
    occupant_count: number(d.occupant_count),
    available_places:
      d.available_places === null ? null : number(d.available_places),
    occupant_capacity:
      d.occupant_capacity === null ? null : number(d.occupant_capacity),
  };
}
export function readStay(input: unknown): HotelStay {
  const d = object(input);
  return {
    id: number(d.id),
    name: string(d.name),
    start_date: day(d.start_date),
    end_date: day(d.end_date),
    days_remaining: number(d.days_remaining),
  };
}
