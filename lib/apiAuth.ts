import { NextResponse } from "next/server";
import { getServerSessionUser } from "@/lib/serverSession";

// Identitas pemanggil yang sudah diverifikasi dari cookie sesi ber-HMAC.
export type SessionUser = {
  id: number;
  username: string;
  fullName: string | null;
  role: string;
};

export type AuthResult =
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse };

// Hanya satu mode yang boleh dipilih. Ketiadaan mode berarti jalur internal.
export const singleMode = (params: URLSearchParams, choices: string[]) => {
  if (params.size === 0) return null;
  const [mode] = params.keys();
  return params.size === 1 && choices.includes(mode) && params.get(mode) === "1" ? mode : false;
};

export const invalidMode = () =>
  NextResponse.json({ error: "Pilihan operasi tidak valid." }, { status: 400 });

// Ambil user sesi terverifikasi. Bila secret tidak dikonfigurasi atau sesi tidak valid,
// gagal-tertutup: kembalikan null (tidak pernah melempar ke pemanggil).
const safeGetSessionUser = async (request: Request): Promise<SessionUser | null> => {
  try {
    const user = await getServerSessionUser(request);
    return (user as SessionUser) || null;
  } catch {
    return null;
  }
};

// Wajib login. Kembalikan { ok, user } atau { ok:false, response:401 }.
export const requireUser = async (request: Request): Promise<AuthResult> => {
  const user = await safeGetSessionUser(request);
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Anda harus login untuk mengakses ini." }, { status: 401 }),
    };
  }
  return { ok: true, user };
};

// Wajib login + peran tertentu. 401 bila tanpa sesi, 403 bila peran tidak diizinkan.
export const requireRole = async (request: Request, roles: string[]): Promise<AuthResult> => {
  const result = await requireUser(request);
  if (!result.ok) return result;
  if (!roles.includes(result.user.role)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Anda tidak memiliki izin untuk aksi ini." }, { status: 403 }),
    };
  }
  return result;
};

export const requireStaff = (request: Request) => requireRole(request, ["Owner", "Admin"]);

// Bentuk aktor untuk log aktivitas dari user sesi (bukan dari body request).
export const actorFromUser = (user: SessionUser) => ({
  id: user.id,
  name: user.fullName || user.username,
  role: user.role,
});
