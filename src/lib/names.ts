const collator = new Intl.Collator("vi", { sensitivity: "base" });

const given = (name: string) => name.trim().split(/\s+/).at(-1) ?? "";

/** So sánh tên kiểu danh sách lớp ở Việt Nam: theo tên (chữ cuối) trước, rồi tới cả họ tên. */
export function compareVietnameseNames(a: string, b: string): number {
  return collator.compare(given(a), given(b)) || collator.compare(a, b);
}
