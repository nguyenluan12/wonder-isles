import { useEffect, useState, type ReactNode } from "react";
import { itemBanksReady, loadItemBanks } from "../../content/bank";
import { SUBJECTS } from "../../content/registry";
import type { SubjectModule } from "../../content/types";
import { Asset } from "./Asset";

const RETRY_MS = 2000;

/** Màn chờ giống lúc nạp màn hình (hòn đảo), không chữ báo lỗi. */
export function LoadingIsland() {
  return (
    <div className="screen screen-center sea loading">
      <Asset k="ui-island" size="xxl" decorative />
    </div>
  );
}

/**
 * Chờ ngân hàng câu tải xong rồi mới hiện màn cần câu hỏi. Tải lỗi (mất mạng) thì lặng lẽ thử lại — trẻ chỉ thấy hòn đảo chờ.
 * `fallback` mặc định là màn chờ toàn trang; trong một mục nhỏ (vd. Xưởng) truyền fallback gọn hơn.
 */
export function ItemBankGate({
  children,
  fallback = <LoadingIsland />,
  subjects = SUBJECTS,
}: {
  children: ReactNode;
  fallback?: ReactNode;
  subjects?: readonly SubjectModule[];
}) {
  const [ready, setReady] = useState(() => itemBanksReady(subjects));
  useEffect(() => {
    if (ready) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const attempt = () =>
      loadItemBanks(subjects).then(
        () => alive && setReady(true),
        () => {
          if (alive) timer = setTimeout(attempt, RETRY_MS);
        },
      );
    void attempt();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [ready, subjects]);
  return ready ? children : fallback;
}
