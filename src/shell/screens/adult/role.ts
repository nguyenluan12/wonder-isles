import { useState } from "react";

export type AdultRole = "parent" | "teacher";
export const ROLE_KEY = "qdtt-adult-role";

function load(): AdultRole | null {
  try {
    const v = localStorage.getItem(ROLE_KEY);
    return v === "parent" || v === "teacher" ? v : null;
  } catch {
    return null;
  }
}

/** Vai trò người lớn trên máy này (nhớ trong localStorage; đổi được bất cứ lúc nào). */
export function useAdultRole(): [AdultRole | null, (r: AdultRole | null) => void] {
  const [role, setRole] = useState(load);
  return [
    role,
    (r) => {
      try {
        if (r) localStorage.setItem(ROLE_KEY, r);
        else localStorage.removeItem(ROLE_KEY);
      } catch {
        /* không lưu được thì chỉ nhớ trong lần này */
      }
      setRole(r);
    },
  ];
}
