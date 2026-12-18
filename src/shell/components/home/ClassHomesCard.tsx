import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { levelDef, roomDef, type RoomId } from "../../../core/home";
import type { HomeSnapshot } from "../../../core/snapshot";
import { playSfx } from "../../../platform/sfx";
import { useGame } from "../../../state/GameProvider";
import { Asset } from "../Asset";
import { CompanionArt } from "../CompanionArt";
import { RoomScene } from "./RoomScene";

type Friend = { key: string; home: HomeSnapshot };

/**
 * Nhà các bạn cùng lớp (lớp học trên mạng, thầy cô đã bật tham quan): chỉ xem, biệt danh thay tên thật.
 * Không chat, không tặng đồ — chỉ ngắm nhà bạn để có ý tưởng trang trí.
 */
export function ClassHomesCard() {
  const { t } = useTranslation();
  const profile = useGame((s) => s.profile);
  const visits = useGame((s) => !!s.settings.classLink?.visits);
  const load = useGame((s) => s.loadClassHomes);
  const [friends, setFriends] = useState<Friend[] | null | "loading">("loading");
  const [open, setOpen] = useState<Friend | null>(null);
  const [tries, setTries] = useState(0);
  const profileId = profile?.id;

  useEffect(() => {
    if (!visits || !profileId) return;
    let alive = true;
    setFriends("loading");
    void load(profileId).then((list) => alive && setFriends(list));
    return () => {
      alive = false;
    };
  }, [visits, profileId, load, tries]);

  if (!visits) return null;
  return (
    <section className="class-homes" aria-label={t("classHomes.title")}>
      <h2>
        <Asset k="ui-home" size="sm" decorative /> {t("classHomes.title")}
      </h2>
      {friends === "loading" ? (
        <p className="garage-tip">{t("classHomes.loading")}</p>
      ) : friends === null ? (
        <p className="garage-tip">
          {t("classHomes.offline")}{" "}
          <button type="button" className="btn btn-small" onClick={() => setTries((n) => n + 1)}>
            {t("classHomes.retry")}
          </button>
        </p>
      ) : friends.length === 0 ? (
        <p className="garage-tip">{t("classHomes.empty")}</p>
      ) : open ? (
        <FriendHouse friend={open} onBack={() => setOpen(null)} />
      ) : (
        <>
          <p className="garage-tip">{t("classHomes.tip")}</p>
          <ul className="class-homes-list">
            {friends.map((f) => (
              <li key={f.key}>
                <button
                  type="button"
                  className="class-home"
                  aria-label={t("classHomes.visit", { nickname: f.home.nickname })}
                  onClick={() => {
                    playSfx("pop");
                    setOpen(f);
                  }}
                >
                  <span className="class-home-yard">
                    <Asset k={levelDef(f.home.level).asset} size="lg" decorative />
                    <span className="class-home-pet">
                      <CompanionArt species={f.home.species} stage={f.home.stage} />
                    </span>
                  </span>
                  <span className="class-home-name">{f.home.nickname}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function FriendHouse({ friend, onBack }: { friend: Friend; onBack(): void }) {
  const { t } = useTranslation();
  const rooms = (Object.keys(friend.home.rooms) as RoomId[]).map((id) => roomDef(id)).filter((r) => r !== undefined);
  const [roomId, setRoomId] = useState<RoomId | null>(rooms[0]?.id ?? null);
  const room = rooms.find((r) => r.id === roomId);
  const data = roomId ? friend.home.rooms[roomId] : undefined;
  return (
    <div className="friend-house">
      <p className="friend-house-head">
        <span className="class-home-pet">
          <CompanionArt species={friend.home.species} stage={friend.home.stage} mood="wave" />
        </span>
        <strong>{t("classHomes.houseOf", { nickname: friend.home.nickname })}</strong>
      </p>
      {rooms.length === 0 ? (
        <p className="garage-tip">{t("classHomes.emptyHouse")}</p>
      ) : (
        <>
          <div className="friend-house-rooms" role="tablist" aria-label={t("classHomes.rooms")}>
            {rooms.map((r) => (
              <button key={r.id} type="button" role="tab" className="tab" aria-selected={r.id === roomId} onClick={() => setRoomId(r.id)}>
                {r.name}
              </button>
            ))}
          </div>
          {room && data && (
            <div className="friend-house-scene">
              <RoomScene room={room} layout={data.placed} wall={data.wall} floor={data.floor}>
                {/* Thú của bạn đứng giữa phòng vẫy chào khách. */}
                <div className="room-pet friend-pet" style={{ left: "50%", top: "88%", zIndex: 88 }}>
                  <CompanionArt species={friend.home.species} stage={friend.home.stage} mood="wave" />
                </div>
              </RoomScene>
            </div>
          )}
        </>
      )}
      <button type="button" className="btn" onClick={onBack}>
        ← {t("classHomes.back")}
      </button>
    </div>
  );
}
