import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { isNodeUnlocked, isRegionUnlocked } from "../../core/progression";
import { useGame } from "../../state/GameProvider";
import { isSleeping } from "../../state/gameStore";
import { findRegion, regionsForTier, useActive } from "../hooks";
import { LessonPlayer } from "../play/LessonPlayer";
import { SessionPlayer } from "../play/SessionPlayer";
import { SleepScreen } from "./SleepScreen";

/** `/play/:regionId/:nodeId` và `/patrol/:regionId`. */
export function PlayScreen({ patrol = false }: { patrol?: boolean }) {
  const navigate = useNavigate();
  const { regionId = "", nodeId = "" } = useParams();
  const { profile, progress } = useActive();
  // Chỉ chặn khi bắt đầu; lượt đang dở được chơi nốt dù vừa hết giờ.
  const sleepingNow = useGame(isSleeping);
  const [blocked] = useState(sleepingNow);

  const found = findRegion(regionId);
  if (!found) return <Navigate to="/map" replace />;
  const { subject, region } = found;
  if (!isRegionUnlocked(regionsForTier(subject, profile.tier), region.id, progress.nodes)) return <Navigate to="/map" replace />;
  const back = `/region/${region.id}`;
  const onExit = () => navigate(back);

  if (blocked) return <SleepScreen />;

  if (patrol) {
    if (!progress.regions[region.id]) return <Navigate to={back} replace />;
    return <SessionPlayer subject={subject} region={region} kind="patrol" nodeId={null} onExit={onExit} />;
  }

  const node = region.nodes.find((n) => n.id === nodeId);
  if (!node || !isNodeUnlocked(region, node.id, progress.nodes)) return <Navigate to={back} replace />;
  if (node.kind === "lesson") return <LessonPlayer subject={subject} region={region} nodeId={node.id} onExit={onExit} />;
  return <SessionPlayer subject={subject} region={region} kind={node.kind} nodeId={node.id} onExit={onExit} />;
}
