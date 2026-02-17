const canvas = document.getElementById("renderCanvas");
const engine = new BABYLON.Engine(canvas, true);

const stationLabel = document.getElementById("stationName");
const messageLabel = document.getElementById("message");
const actionBtn = document.getElementById("actionBtn");
const doorBtn = document.getElementById("doorBtn");
const ttsBtn = document.getElementById("ttsBtn");
const coachText = document.getElementById("coachText");
const speedValue = document.getElementById("speedValue");
const throttleBtn = document.getElementById("throttleBtn");
const moneyValue = document.getElementById("moneyValue");
const costValue = document.getElementById("costValue");
const onboardValue = document.getElementById("onboardValue");
const pendingValue = document.getElementById("pendingValue");
const miniMapTrack = document.getElementById("miniMapTrack");
const mapTrain = document.getElementById("mapTrain");
const mapCurrent = document.getElementById("mapCurrent");
const mapTooltip = document.getElementById("mapTooltip");
const timeValue = document.getElementById("timeValue");
const weatherValue = document.getElementById("weatherValue");

const stationDefs = [
  { name: "서울역", theme: "city" },
  { name: "공덕", theme: "city" },
  { name: "홍대입구", theme: "city" },
  { name: "디지털미디어시티", theme: "city" },
  { name: "마곡나루", theme: "city" },
  { name: "김포공항", theme: "airport" },
  { name: "계양", theme: "town" },
  { name: "검암", theme: "town" },
  { name: "청라국제도시", theme: "city" },
  { name: "영종", theme: "island" },
  { name: "운서", theme: "town" },
  { name: "공항화물청사", theme: "airport" },
  { name: "인천공항1터미널", theme: "airport" },
  { name: "인천공항2터미널", theme: "airport" },
];
const stationSpacing = 180;
const stations = stationDefs.map((station, idx) => ({
  ...station,
  x: idx * stationSpacing,
}));
const trackHalfGauge = 0.9;
const railDepth = 0.28;
const sleeperDepth = 3.6;

const createScene = async () => {
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.73, 0.88, 1.0, 1.0);
  const routeStartX = stations[0].x;
  const routeEndX = stations[stations.length - 1].x;
  const routeCenterX = (routeStartX + routeEndX) / 2;
  const routeLength = routeEndX - routeStartX + 220;
  const mapLeft = 6;
  const mapRight = 6;
  const mapUsableWidth = miniMapTrack.clientWidth - mapLeft - mapRight;
  const defaultCameraRadius = 45;
  const stationFocusRadius = 25;
  const positionToMapX = (x) => {
    const ratio = (x - routeStartX) / Math.max(1, routeEndX - routeStartX);
    return mapLeft + ratio * mapUsableWidth;
  };

  stations.forEach((station) => {
    const mark = document.createElement("div");
    mark.className = "map-station";
    mark.style.left = `${positionToMapX(station.x)}px`;
    miniMapTrack.appendChild(mark);
  });
  const mapStationEls = Array.from(miniMapTrack.querySelectorAll(".map-station"));

  mapStationEls.forEach((dot, idx) => {
    dot.addEventListener("mouseenter", () => {
      mapTooltip.style.display = "block";
      mapTooltip.style.left = dot.style.left;
      mapTooltip.textContent = stations[idx].name;
    });
    dot.addEventListener("mouseleave", () => {
      mapTooltip.style.display = "none";
    });
  });

  const updateMiniMap = (x) => {
    mapTrain.style.left = `${positionToMapX(x)}px`;
    if (moving) {
      mapCurrent.textContent = `이동 중: ${stations[currentStation].name} → ${stations[targetStation].name}`;
    } else {
      mapCurrent.textContent = `현재: ${stations[currentStation].name}`;
    }
  };

  const camera = new BABYLON.ArcRotateCamera(
    "camera",
    -Math.PI / 2,
    1.1,
    45,
    new BABYLON.Vector3(stations[0].x, 1.8, 0),
    scene
  );
  camera.attachControl(canvas, true);
  camera.lowerRadiusLimit = 20;
  camera.upperRadiusLimit = 80;
  camera.wheelDeltaPercentage = 0.01;
  camera.radius = defaultCameraRadius;

  const light = new BABYLON.HemisphericLight(
    "hemi",
    new BABYLON.Vector3(0, 1, 0),
    scene
  );
  light.intensity = 0.95;

  const sun = new BABYLON.DirectionalLight(
    "sun",
    new BABYLON.Vector3(-0.2, -1, -0.1),
    scene
  );
  sun.position = new BABYLON.Vector3(100, 140, 0);
  sun.intensity = 0.85;
  scene.imageProcessingConfiguration.contrast = 1.15;
  scene.imageProcessingConfiguration.exposure = 1.05;

  const ground = BABYLON.MeshBuilder.CreateGround(
    "ground",
    { width: routeLength + 500, height: 440 },
    scene
  );
  ground.position.x = routeCenterX;
  const groundMat = new BABYLON.StandardMaterial("groundMat", scene);
  groundMat.diffuseColor = new BABYLON.Color3(0.38, 0.56, 0.38);
  groundMat.specularColor = new BABYLON.Color3(0.05, 0.05, 0.05);
  ground.material = groundMat;

  const trackBed = BABYLON.MeshBuilder.CreateGround(
    "trackBed",
    { width: routeLength + 180, height: 18 },
    scene
  );
  trackBed.position.x = routeCenterX;
  trackBed.position.y = 0.015;
  const trackBedMat = new BABYLON.StandardMaterial("trackBedMat", scene);
  trackBedMat.diffuseColor = new BABYLON.Color3(0.45, 0.45, 0.46);
  trackBedMat.specularColor = new BABYLON.Color3(0.07, 0.07, 0.07);
  trackBed.material = trackBedMat;

  // 선로
  const railMat = new BABYLON.StandardMaterial("railMat", scene);
  railMat.diffuseColor = new BABYLON.Color3(0.28, 0.28, 0.31);
  railMat.specularColor = new BABYLON.Color3(0.35, 0.35, 0.36);

  const leftRail = BABYLON.MeshBuilder.CreateBox(
    "leftRail",
    { width: routeLength + 140, height: 0.2, depth: railDepth },
    scene
  );
  leftRail.position = new BABYLON.Vector3(routeCenterX, 0.11, -trackHalfGauge);
  leftRail.material = railMat;

  const rightRail = leftRail.clone("rightRail");
  rightRail.position.z = trackHalfGauge;

  const sleeperMat = new BABYLON.StandardMaterial("sleeperMat", scene);
  sleeperMat.diffuseColor = new BABYLON.Color3(0.33, 0.24, 0.15);
  sleeperMat.specularColor = new BABYLON.Color3(0.02, 0.02, 0.02);

  for (let i = routeStartX - 40; i <= routeEndX + 40; i += 5) {
    const sleeper = BABYLON.MeshBuilder.CreateBox(
      `sleeper_${i}`,
      { width: 3.1, height: 0.16, depth: sleeperDepth },
      scene
    );
    sleeper.position = new BABYLON.Vector3(i, 0.06, 0);
    sleeper.material = sleeperMat;

    const tieBar = BABYLON.MeshBuilder.CreateBox(
      `tieBar_${i}`,
      { width: 0.6, height: 0.08, depth: 2.1 },
      scene
    );
    tieBar.position = new BABYLON.Vector3(i, 0.17, 0);
    tieBar.material = railMat;
  }

  // 다리 + 물 구간
  const flowStrips = [];
  const riverMat = new BABYLON.StandardMaterial("riverMat", scene);
  riverMat.diffuseColor = new BABYLON.Color3(0.12, 0.42, 0.58);
  riverMat.emissiveColor = new BABYLON.Color3(0.03, 0.1, 0.14);
  riverMat.alpha = 0.88;

  const bridgeMat = new BABYLON.StandardMaterial("bridgeMat", scene);
  bridgeMat.diffuseColor = new BABYLON.Color3(0.45, 0.47, 0.5);
  bridgeMat.specularColor = new BABYLON.Color3(0.06, 0.06, 0.06);

  const flowMat = new BABYLON.StandardMaterial("flowMat", scene);
  flowMat.diffuseColor = new BABYLON.Color3(0.5, 0.85, 0.95);
  flowMat.emissiveColor = new BABYLON.Color3(0.12, 0.24, 0.28);
  flowMat.alpha = 0.23;

  const createBridgeSection = (name, startX, endX) => {
    const bridgeCenterX = (startX + endX) / 2;
    const bridgeLength = endX - startX;
    const river = BABYLON.MeshBuilder.CreateGround(
      `riverSurface_${name}`,
      { width: bridgeLength + 22, height: 16 },
      scene
    );
    river.position = new BABYLON.Vector3(bridgeCenterX, 0.02, 0);
    river.material = riverMat;

    const bridgeDeck = BABYLON.MeshBuilder.CreateBox(
      `bridgeDeck_${name}`,
      { width: bridgeLength + 16, height: 0.22, depth: 8.5 },
      scene
    );
    bridgeDeck.position = new BABYLON.Vector3(bridgeCenterX, 0.2, 0);
    bridgeDeck.material = bridgeMat;

    const railGuardL = BABYLON.MeshBuilder.CreateBox(
      `bridgeGuardLeft_${name}`,
      { width: bridgeLength + 16, height: 0.45, depth: 0.22 },
      scene
    );
    railGuardL.position = new BABYLON.Vector3(bridgeCenterX, 0.54, -3.95);
    railGuardL.material = bridgeMat;

    const railGuardR = railGuardL.clone(`bridgeGuardRight_${name}`);
    railGuardR.position.z = 3.95;

    for (let x = startX - 4; x <= endX + 4; x += 18) {
      const pier = BABYLON.MeshBuilder.CreateBox(
        `bridgePier_${name}_${x}`,
        { width: 1.8, height: 2.2, depth: 5.8 },
        scene
      );
      pier.position = new BABYLON.Vector3(x, -1.0, 0);
      pier.material = bridgeMat;
    }

    for (let i = 0; i < 26; i += 1) {
      const strip = BABYLON.MeshBuilder.CreateGround(
        `riverFlow_${name}_${i}`,
        { width: 8 + (i % 4), height: 0.3 },
        scene
      );
      strip.position = new BABYLON.Vector3(
        startX + Math.random() * bridgeLength,
        0.03,
        -6 + Math.random() * 12
      );
      strip.material = flowMat;
      flowStrips.push({ mesh: strip, startX, endX, idx: i });
    }
  };

  const unseoIndex = stations.findIndex((s) => s.name === "운서");
  const cargoIndex = stations.findIndex((s) => s.name === "공항화물청사");
  createBridgeSection("unseo_cargo", stations[unseoIndex].x + 26, stations[cargoIndex].x - 26);

  const gongdeokIndex = stations.findIndex((s) => s.name === "공덕");
  const hongdaeIndex = stations.findIndex((s) => s.name === "홍대입구");
  createBridgeSection("gongdeok_hongdae", stations[gongdeokIndex].x + 26, stations[hongdaeIndex].x - 26);

  const platformMat = new BABYLON.StandardMaterial("platformMat", scene);
  platformMat.diffuseColor = new BABYLON.Color3(0.62, 0.64, 0.66);
  platformMat.specularColor = new BABYLON.Color3(0.09, 0.09, 0.09);
  const canopyMat = new BABYLON.StandardMaterial("canopyMat", scene);
  canopyMat.diffuseColor = new BABYLON.Color3(0.2, 0.35, 0.5);
  canopyMat.specularColor = new BABYLON.Color3(0.15, 0.15, 0.15);
  const lampMat = new BABYLON.StandardMaterial("lampMat", scene);
  lampMat.diffuseColor = new BABYLON.Color3(0.95, 0.91, 0.68);
  lampMat.emissiveColor = new BABYLON.Color3(0.5, 0.48, 0.32);
  const stationLampMeshes = [];

  const createPlatform = (station, idx) => {
    const side = idx % 2 === 0 ? -1 : 1;
    const zBase = side * 6.2;
    const platform = BABYLON.MeshBuilder.CreateBox(
      `platform_${station.name}`,
      { width: 36, height: 0.55, depth: 3.4 },
      scene
    );
    platform.position = new BABYLON.Vector3(station.x, 0.28, zBase);
    platform.material = platformMat;

    const canopy = BABYLON.MeshBuilder.CreateBox(
      `canopy_${station.name}`,
      { width: 18, height: 0.22, depth: 2.6 },
      scene
    );
    canopy.position = new BABYLON.Vector3(station.x, 3.4, zBase);
    canopy.material = canopyMat;

    for (let i = -1; i <= 1; i += 1) {
      const post = BABYLON.MeshBuilder.CreateBox(
        `canopyPost_${station.name}_${i}`,
        { width: 0.2, height: 3, depth: 0.2 },
        scene
      );
      post.position = new BABYLON.Vector3(station.x + i * 6, 1.6, zBase);
      post.material = canopyMat;

      const lamp = BABYLON.MeshBuilder.CreateSphere(
        `platformLamp_${station.name}_${i}`,
        { diameter: 0.35 },
        scene
      );
      lamp.position = new BABYLON.Vector3(station.x + i * 6, 3.0, zBase + side * 0.9);
      lamp.material = lampMat;
      stationLampMeshes.push(lamp);
    }
  };

  stations.forEach((station, idx) => {
    createPlatform(station, idx);
  });

  const createTunnelSection = (startX, endX) => {
    const roofMat = new BABYLON.StandardMaterial(`tunnelRoofMat_${startX}`, scene);
    roofMat.diffuseColor = new BABYLON.Color3(0.32, 0.34, 0.37);
    const wallMat = new BABYLON.StandardMaterial(`tunnelWallMat_${startX}`, scene);
    wallMat.diffuseColor = new BABYLON.Color3(0.26, 0.28, 0.31);

    for (let x = startX; x <= endX; x += 7) {
      const roof = BABYLON.MeshBuilder.CreateBox(
        `tunnelRoof_${x}`,
        { width: 6.5, height: 0.8, depth: 8.6 },
        scene
      );
      roof.position = new BABYLON.Vector3(x, 6.5, 0);
      roof.material = roofMat;

      const leftWall = BABYLON.MeshBuilder.CreateBox(
        `tunnelLeftWall_${x}`,
        { width: 6.5, height: 6.2, depth: 0.8 },
        scene
      );
      leftWall.position = new BABYLON.Vector3(x, 3.3, -4.2);
      leftWall.material = wallMat;

      const rightWall = BABYLON.MeshBuilder.CreateBox(
        `tunnelRightWall_${x}`,
        { width: 6.5, height: 6.2, depth: 0.8 },
        scene
      );
      rightWall.position = new BABYLON.Vector3(x, 3.3, 4.2);
      rightWall.material = wallMat;
    }

    const entranceMat = new BABYLON.StandardMaterial(`tunnelEntranceMat_${startX}`, scene);
    entranceMat.diffuseColor = new BABYLON.Color3(0.43, 0.46, 0.5);

    const createTunnelPortal = (name, x) => {
      const top = BABYLON.MeshBuilder.CreateBox(
        `${name}_top`,
        { width: 1.8, height: 1.0, depth: 10.2 },
        scene
      );
      top.position = new BABYLON.Vector3(x, 7.2, 0);
      top.material = entranceMat;

      const leftCol = BABYLON.MeshBuilder.CreateBox(
        `${name}_left`,
        { width: 1.8, height: 7.0, depth: 1.2 },
        scene
      );
      leftCol.position = new BABYLON.Vector3(x, 3.5, -4.5);
      leftCol.material = entranceMat;

      const rightCol = BABYLON.MeshBuilder.CreateBox(
        `${name}_right`,
        { width: 1.8, height: 7.0, depth: 1.2 },
        scene
      );
      rightCol.position = new BABYLON.Vector3(x, 3.5, 4.5);
      rightCol.material = entranceMat;
    };

    createTunnelPortal(`tunnelEntrance_${startX}`, startX - 3.6);
    createTunnelPortal(`tunnelExit_${endX}`, endX + 3.6);
  };

  const tunnels = [
    { startX: stations[3].x + 24, endX: stations[4].x - 24 },
    { startX: stations[7].x + 24, endX: stations[8].x - 24 },
    { startX: stations[10].x + 24, endX: stations[11].x - 24 },
    { startX: stations[11].x + 24, endX: stations[12].x - 24 },
  ].filter((tunnel) => tunnel.endX > tunnel.startX);
  tunnels.forEach((tunnel) => {
    createTunnelSection(tunnel.startX, tunnel.endX);
  });

  const signalPostMat = new BABYLON.StandardMaterial("signalPostMat", scene);
  signalPostMat.diffuseColor = new BABYLON.Color3(0.15, 0.15, 0.15);
  const redMat = new BABYLON.StandardMaterial("signalRedMat", scene);
  redMat.diffuseColor = new BABYLON.Color3(0.42, 0.06, 0.06);
  redMat.emissiveColor = new BABYLON.Color3(1.0, 0.14, 0.14);
  const greenMat = new BABYLON.StandardMaterial("signalGreenMat", scene);
  greenMat.diffuseColor = new BABYLON.Color3(0.05, 0.35, 0.08);
  greenMat.emissiveColor = new BABYLON.Color3(0.05, 0.55, 0.1);

  const signalMeshes = [];
  const createSignal = (x) => {
    const pole = BABYLON.MeshBuilder.CreateCylinder(
      `signalPole_${x}`,
      { diameter: 0.35, height: 5.4 },
      scene
    );
    pole.position = new BABYLON.Vector3(x, 2.7, -(trackHalfGauge + 2.3));
    pole.material = signalPostMat;

    const body = BABYLON.MeshBuilder.CreateBox(
      `signalBody_${x}`,
      { width: 0.95, height: 1.8, depth: 0.8 },
      scene
    );
    body.position = new BABYLON.Vector3(x, 4.35, -(trackHalfGauge + 2.3));
    body.material = signalPostMat;

    const redLamp = BABYLON.MeshBuilder.CreateSphere(
      `signalRed_${x}`,
      { diameter: 0.42 },
      scene
    );
    redLamp.position = new BABYLON.Vector3(x, 4.72, -(trackHalfGauge + 1.85));
    redLamp.material = redMat;

    const greenLamp = BABYLON.MeshBuilder.CreateSphere(
      `signalGreen_${x}`,
      { diameter: 0.42 },
      scene
    );
    greenLamp.position = new BABYLON.Vector3(x, 4.0, -(trackHalfGauge + 1.85));
    greenLamp.material = greenMat;

    signalMeshes.push({ redLamp, greenLamp, x });
  };

  for (let i = 1; i < stations.length; i += 1) {
    const x = stations[i].x - 16;
    createSignal(x);
  }

  const setSignalColor = (signal, isGreen) => {
    if (isGreen) {
      signal.redLamp.visibility = 0.25;
      signal.greenLamp.visibility = 1;
    } else {
      signal.redLamp.visibility = 1;
      signal.greenLamp.visibility = 0.25;
    }
  };

  const makeStationSign = (station) => {
    const makeOneSideSign = (suffix, zPos, rotateY) => {
      const pole = BABYLON.MeshBuilder.CreateBox(
        `pole_${station.name}_${suffix}`,
        { width: 0.25, height: 3.5, depth: 0.25 },
        scene
      );
      pole.position = new BABYLON.Vector3(station.x, 1.75, zPos);

      const board = BABYLON.MeshBuilder.CreatePlane(
        `board_${station.name}_${suffix}`,
        { width: 11.5, height: 2.6 },
        scene
      );
      board.position = new BABYLON.Vector3(station.x, 3.25, zPos);
      board.rotation.y = rotateY;

      const tex = new BABYLON.DynamicTexture(`label_${station.name}_${suffix}`, { width: 1024, height: 256 }, scene, false);
      tex.hasAlpha = true;
      tex.drawText(station.name, null, 170, "bold 92px Noto Sans KR", "#0f3e65", "#ffffff", true, true);

      const boardMat = new BABYLON.StandardMaterial(`boardMat_${station.name}_${suffix}`, scene);
      boardMat.diffuseTexture = tex;
      board.material = boardMat;
    };

    makeOneSideSign("left", -7.5, 0);
    makeOneSideSign("right", 7.5, Math.PI);

    const stopLine = BABYLON.MeshBuilder.CreateGround(
      `stopLine_${station.name}`,
      { width: 2.4, height: 6.2 },
      scene
    );
    stopLine.position = new BABYLON.Vector3(station.x, 0.021, 0);
    stopLine.rotation.x = Math.PI / 2;
    const stopLineMat = new BABYLON.StandardMaterial(`stopLineMat_${station.name}`, scene);
    stopLineMat.diffuseColor = new BABYLON.Color3(1, 1, 0.82);
    stopLine.material = stopLineMat;

    return { stopLineMat };
  };

  const makeThemeObjects = (station) => {
    const farFrontZ = 32;
    const farBackZ = -42;
    if (station.theme === "airport") {
      const towerMat = new BABYLON.StandardMaterial(`towerMat_${station.x}`, scene);
      towerMat.diffuseColor = new BABYLON.Color3(0.66, 0.7, 0.76);
      const tower = BABYLON.MeshBuilder.CreateCylinder(
        `airportTower_${station.x}`,
        { diameterTop: 2, diameterBottom: 4, height: 10 },
        scene
      );
      tower.position = new BABYLON.Vector3(station.x - 22, 5, farFrontZ);
      tower.material = towerMat;

      const terminal = BABYLON.MeshBuilder.CreateBox(
        `terminal_${station.x}`,
        { width: 20, height: 4, depth: 6.5 },
        scene
      );
      terminal.position = new BABYLON.Vector3(station.x + 12, 2, farFrontZ + 2);
      terminal.material = towerMat;
    }

    if (station.theme === "town") {
      const houseMat = new BABYLON.StandardMaterial(`houseMat_${station.x}`, scene);
      houseMat.diffuseColor = new BABYLON.Color3(0.82, 0.7, 0.55);
      for (let i = 0; i < 4; i++) {
        const house = BABYLON.MeshBuilder.CreateBox(
          `house_${station.x}_${i}`,
          { width: 6.5, height: 4 + i * 0.7, depth: 5.5 },
          scene
        );
        house.position = new BABYLON.Vector3(station.x - 20 + i * 8, 2 + i * 0.35, farFrontZ - 1);
        house.material = houseMat;
      }
    }

    if (station.theme === "island") {
      const trunkMat = new BABYLON.StandardMaterial(`trunkMat_${station.x}`, scene);
      trunkMat.diffuseColor = new BABYLON.Color3(0.42, 0.3, 0.2);
      const treeTrunk = BABYLON.MeshBuilder.CreateCylinder(
        `trunk_${station.x}`,
        { diameter: 1.1, height: 5 },
        scene
      );
      treeTrunk.position = new BABYLON.Vector3(station.x - 16, 2.5, farFrontZ - 3);
      treeTrunk.material = trunkMat;

      const leaf = BABYLON.MeshBuilder.CreateSphere(
        `leaf_${station.x}`,
        { diameter: 6 },
        scene
      );
      leaf.position = new BABYLON.Vector3(station.x - 16, 6.8, farFrontZ - 3);
      const leafMat = new BABYLON.StandardMaterial(`leafMat_${station.x}`, scene);
      leafMat.diffuseColor = new BABYLON.Color3(0.2, 0.65, 0.25);
      leaf.material = leafMat;
    }

    if (station.theme === "city") {
      const cityMat = new BABYLON.StandardMaterial(`cityMat_${station.x}`, scene);
      cityMat.diffuseColor = new BABYLON.Color3(0.52, 0.59, 0.69);
      for (let i = 0; i < 6; i++) {
        const building = BABYLON.MeshBuilder.CreateBox(
          `building_${station.x}_${i}`,
          { width: 6, height: 8 + i * 1.3, depth: 6 },
          scene
        );
        building.position = new BABYLON.Vector3(station.x - 24 + i * 8, 4 + i * 0.65, farBackZ);
        building.material = cityMat;
      }
    }
  };

  const stationVisuals = [];
  stations.forEach((station, idx) => {
    stationVisuals[idx] = makeStationSign(station);
    makeThemeObjects(station);
  });

  const skylineMat = new BABYLON.StandardMaterial("skylineMat", scene);
  skylineMat.diffuseColor = new BABYLON.Color3(0.44, 0.52, 0.6);
  skylineMat.specularColor = new BABYLON.Color3(0.03, 0.03, 0.03);
  for (let i = 0; i < 42; i += 1) {
    const bx = routeStartX - 120 + i * ((routeEndX - routeStartX + 240) / 41);
    const b = BABYLON.MeshBuilder.CreateBox(
      `skyline_${i}`,
      { width: 10 + (i % 3) * 4, height: 20 + (i % 7) * 4, depth: 10 },
      scene
    );
    b.position = new BABYLON.Vector3(bx, 10 + (i % 7) * 2, -68 - (i % 2) * 7);
    b.material = skylineMat;
  }

  const cloudMat = new BABYLON.StandardMaterial("cloudMat", scene);
  cloudMat.diffuseColor = new BABYLON.Color3(1, 1, 1);
  cloudMat.alpha = 0.84;
  for (let i = 0; i < 18; i += 1) {
    const cloud = BABYLON.MeshBuilder.CreateSphere(
      `cloud_${i}`,
      { diameterX: 10 + (i % 4) * 3, diameterY: 3.2, diameterZ: 5 + (i % 5) * 2 },
      scene
    );
    cloud.position = new BABYLON.Vector3(
      routeStartX - 80 + i * ((routeEndX - routeStartX + 160) / 17),
      30 + (i % 4) * 2,
      55 + (i % 3) * 8
    );
    cloud.material = cloudMat;
  }

  const rainMat = new BABYLON.StandardMaterial("rainMat", scene);
  rainMat.diffuseColor = new BABYLON.Color3(0.75, 0.86, 0.95);
  rainMat.alpha = 0.45;
  const rainDrops = [];
  for (let i = 0; i < 180; i += 1) {
    const drop = BABYLON.MeshBuilder.CreateBox(
      `rain_${i}`,
      { width: 0.04, height: 1.2, depth: 0.04 },
      scene
    );
    drop.position = new BABYLON.Vector3(
      routeStartX + Math.random() * (routeEndX - routeStartX),
      10 + Math.random() * 16,
      -24 + Math.random() * 48
    );
    drop.material = rainMat;
    drop.isVisible = false;
    rainDrops.push(drop);
  }

  let rainEnabled = false;
  let weatherFogDensity = 0;
  let weatherFogColor = new BABYLON.Color3(0.78, 0.84, 0.9);
  const setRainEnabled = (enabled) => {
    rainEnabled = enabled;
    for (let i = 0; i < rainDrops.length; i += 1) {
      rainDrops[i].isVisible = enabled;
    }
  };

  const setStationLights = (enabled) => {
    for (let i = 0; i < stationLampMeshes.length; i += 1) {
      stationLampMeshes[i].material.emissiveColor = enabled
        ? new BABYLON.Color3(0.85, 0.8, 0.55)
        : new BABYLON.Color3(0.22, 0.2, 0.14);
    }
  };

  const timeProfiles = {
    day: {
      label: "낮",
      clear: new BABYLON.Color4(0.72, 0.86, 1.0, 1),
      hemi: 0.95,
      sun: 0.85,
      exposure: 1.05,
      contrast: 1.15,
      ground: new BABYLON.Color3(0.38, 0.56, 0.38),
      sky: new BABYLON.Color3(0.44, 0.52, 0.6),
      cloudAlpha: 0.84,
      stationLights: false,
    },
    sunset: {
      label: "노을",
      clear: new BABYLON.Color4(0.98, 0.62, 0.38, 1),
      hemi: 0.7,
      sun: 0.5,
      exposure: 1.0,
      contrast: 1.18,
      ground: new BABYLON.Color3(0.47, 0.42, 0.34),
      sky: new BABYLON.Color3(0.52, 0.39, 0.46),
      cloudAlpha: 0.72,
      stationLights: true,
    },
    night: {
      label: "밤",
      clear: new BABYLON.Color4(0.06, 0.09, 0.16, 1),
      hemi: 0.28,
      sun: 0.12,
      exposure: 0.85,
      contrast: 1.22,
      ground: new BABYLON.Color3(0.2, 0.26, 0.22),
      sky: new BABYLON.Color3(0.23, 0.28, 0.36),
      cloudAlpha: 0.45,
      stationLights: true,
    },
  };

  const weatherProfiles = {
    clear: { label: "맑음", rain: false, fogDensity: 0, fogColor: new BABYLON.Color3(0.78, 0.84, 0.9) },
    rain: { label: "비", rain: true, fogDensity: 0.0035, fogColor: new BABYLON.Color3(0.62, 0.68, 0.76) },
    fog: { label: "안개", rain: false, fogDensity: 0.006, fogColor: new BABYLON.Color3(0.75, 0.78, 0.82) },
  };

  let currentTimeKey = "day";
  let currentWeatherKey = "clear";
  let nextEnvironmentChangeAt = performance.now() + 15000;

  const applyEnvironment = () => {
    const timeProfile = timeProfiles[currentTimeKey];
    const weatherProfile = weatherProfiles[currentWeatherKey];

    scene.clearColor = timeProfile.clear;
    light.intensity = timeProfile.hemi;
    sun.intensity = timeProfile.sun;
    scene.imageProcessingConfiguration.exposure = timeProfile.exposure;
    scene.imageProcessingConfiguration.contrast = timeProfile.contrast;
    groundMat.diffuseColor = timeProfile.ground;
    skylineMat.diffuseColor = timeProfile.sky;
    cloudMat.alpha = timeProfile.cloudAlpha;
    setStationLights(timeProfile.stationLights);

    weatherFogDensity = weatherProfile.fogDensity;
    weatherFogColor = weatherProfile.fogColor;
    setRainEnabled(weatherProfile.rain);

    timeValue.textContent = timeProfile.label;
    weatherValue.textContent = weatherProfile.label;
  };

  applyEnvironment();

  let trainRoot;
  let secondCar = null;
  const headLights = [];
  const headLightBulbs = [];
  let trainLength = 8;
  let carriageGap = 4.2;
  let baseTrainY = 0.55;
  let secondCarX = stations[0].x;
  let secondCarVX = 0;
  let travelPhase = 0;
  const modelForwardOffsetY = 0;

  const setTrainHeading = (dir, speedRatio) => {
    const yaw = dir > 0 ? 0 : Math.PI;
    const swayRoll = Math.sin(travelPhase * 5.4) * 0.012 * speedRatio;
    const swayPitch = Math.sin(travelPhase * 3.2 + 0.7) * 0.01 * speedRatio * dir;
    trainRoot.rotation.y = yaw + modelForwardOffsetY;
    trainRoot.rotation.z = swayRoll;
    trainRoot.rotation.x = swayPitch;
  };

  const updateTrainFormation = (dt, speedRatio) => {
    if (!secondCar) {
      return;
    }
    const forwardDir = trainRoot.rotation.y >= Math.PI / 2 ? -1 : 1;
    const desiredX = trainRoot.position.x - carriageGap * forwardDir;
    const springK = 86;
    const damping = 24;
    secondCarVX += (springK * (desiredX - secondCarX) - damping * secondCarVX) * dt;
    secondCarX += secondCarVX * dt;

    // 객차가 앞차를 파고들어 중첩되지 않도록 최소 간격을 강제한다.
    const minCoupledGap = carriageGap * 0.96;
    const maxCoupledGap = carriageGap * 1.06;
    const forwardDistance = (trainRoot.position.x - secondCarX) * forwardDir;
    if (forwardDistance < minCoupledGap) {
      secondCarX = trainRoot.position.x - minCoupledGap * forwardDir;
      secondCarVX = 0;
    } else if (forwardDistance > maxCoupledGap) {
      secondCarX = trainRoot.position.x - maxCoupledGap * forwardDir;
      secondCarVX = 0;
    }

    secondCar.position.x = secondCarX;
    secondCar.position.y = baseTrainY + Math.sin(travelPhase * 5.4 + 0.5) * 0.007 * speedRatio;
    secondCar.position.z = trainRoot.position.z;
    secondCar.rotation.y = trainRoot.rotation.y;
    secondCar.rotation.z = Math.sin(travelPhase * 5.4 + 0.5) * 0.015 * speedRatio;
    secondCar.rotation.x = Math.sin(travelPhase * 3.2 + 1.2) * 0.008 * speedRatio * forwardDir;
  };
  try {
    const result = await BABYLON.SceneLoader.ImportMeshAsync("", "./mdl/", "train.glb", scene);
    trainRoot = result.meshes[0];
    const rawBounds = trainRoot.getHierarchyBoundingVectors(true);
    const rawSizeX = Math.max(0.001, rawBounds.max.x - rawBounds.min.x);
    const rawSizeZ = Math.max(0.001, rawBounds.max.z - rawBounds.min.z);
    const rawCrossSection = Math.min(rawSizeX, rawSizeZ);
    const targetTrainWidth = 3.2;
    const fitScale = targetTrainWidth / rawCrossSection;
    trainRoot.scaling = new BABYLON.Vector3(fitScale, fitScale, fitScale);

    const bounds = trainRoot.getHierarchyBoundingVectors(true);
    const sizeX = bounds.max.x - bounds.min.x;
    const sizeZ = bounds.max.z - bounds.min.z;
    const railTopY = 0.21;
    const wheelContactOffset = 0.03;
    baseTrainY = railTopY - bounds.min.y - wheelContactOffset;
    const modelLength = Math.max(sizeX, sizeZ);
    trainLength = modelLength;
    carriageGap = BABYLON.Scalar.Clamp(modelLength * 0.35, 3.6, 4.8);
    secondCar = trainRoot.clone("train_car_2");
    if (secondCar) {
      secondCar.scaling = trainRoot.scaling.clone();
    }
  } catch (err) {
    // 모델 로드 실패 시 대체 기차
    trainRoot = BABYLON.MeshBuilder.CreateBox(
      "fallbackTrain",
      { width: 8, height: 3, depth: 2.5 },
      scene
    );
    const trainMat = new BABYLON.StandardMaterial("fallbackTrainMat", scene);
    trainMat.diffuseColor = new BABYLON.Color3(0.9, 0.2, 0.15);
    trainRoot.material = trainMat;

    secondCar = BABYLON.MeshBuilder.CreateBox(
      "fallbackTrain2",
      { width: 8, height: 3, depth: 2.5 },
      scene
    );
    secondCar.material = trainMat;
  }

  trainRoot.position = new BABYLON.Vector3(stations[0].x, baseTrainY, 0);
  trainRoot.rotation = new BABYLON.Vector3(0, 0, 0);
  const createHeadLight = (name, zOffset) => {
    const spot = new BABYLON.SpotLight(
      name,
      new BABYLON.Vector3(0, 1.0, zOffset),
      new BABYLON.Vector3(1, -0.05, 0),
      Math.PI / 4.3,
      20,
      scene
    );
    spot.diffuse = new BABYLON.Color3(0.98, 0.96, 0.82);
    spot.specular = new BABYLON.Color3(0.98, 0.96, 0.82);
    spot.range = 78;
    spot.intensity = 0;
    headLights.push(spot);

    const bulbMat = new BABYLON.StandardMaterial(`${name}_bulbMat`, scene);
    bulbMat.diffuseColor = new BABYLON.Color3(0.85, 0.82, 0.66);
    bulbMat.emissiveColor = new BABYLON.Color3(0, 0, 0);
    const bulb = BABYLON.MeshBuilder.CreateSphere(`${name}_bulb`, { diameter: 0.16 }, scene);
    bulb.position = new BABYLON.Vector3(0, 1.0, zOffset);
    bulb.material = bulbMat;
    headLightBulbs.push({ bulb, bulbMat, zOffset });
  };
  createHeadLight("trainHeadLightL", -0.42);
  createHeadLight("trainHeadLightR", 0.42);
  const updateHeadlights = (forceOn = false) => {
    const shouldOn =
      forceOn ||
      currentTimeKey === "night" ||
      currentTimeKey === "sunset" ||
      currentWeatherKey === "rain";
    const baseIntensity = shouldOn ? (currentWeatherKey === "fog" ? 4.2 : 3.4) : 0;
    const dir = trainRoot.rotation.y >= Math.PI / 2 ? -1 : 1;
    const frontOffset = trainLength * 0.48;
    for (let i = 0; i < headLights.length; i += 1) {
      const light = headLights[i];
      const zOffset = i === 0 ? -0.42 : 0.42;
      light.position.x = trainRoot.position.x + frontOffset * dir;
      light.position.y = trainRoot.position.y + 0.95;
      light.position.z = trainRoot.position.z + zOffset;
      light.direction = new BABYLON.Vector3(dir, -0.05, 0);
      light.intensity = baseIntensity;
    }
    for (let i = 0; i < headLightBulbs.length; i += 1) {
      const hb = headLightBulbs[i];
      hb.bulb.position.x = trainRoot.position.x + frontOffset * dir;
      hb.bulb.position.y = trainRoot.position.y + 0.95;
      hb.bulb.position.z = trainRoot.position.z + hb.zOffset;
      hb.bulbMat.emissiveColor = shouldOn
        ? new BABYLON.Color3(1.0, 0.95, 0.72)
        : new BABYLON.Color3(0, 0, 0);
    }
  };
  updateHeadlights();

  secondCarX = trainRoot.position.x - carriageGap;
  updateTrainFormation(0, 0);

  let currentStation = 0;
  let direction = 1;
  let targetStation = 1;
  let moving = false;
  let currentSpeed = 0;
  let throttleHeld = false;
  let doorsOpen = false;
  let servedThisStop = false;
  let isBoardingSequence = false;
  let money = 10000;
  let operatingCost = 0;
  let revenueTotal = 0;
  const onboardPassengers = [];
  let waitingPassengers = [];
  let transferPassengers = [];
  const trainCapacity = 30;
  const maxRunSpeed = 45;
  const acceleration = 17;
  const deceleration = 22;
  const farePerPassenger = 1000;
  const runCostPerDeparture = 500;
  speedValue.textContent = `${Math.round(currentSpeed)}`;
  let audioCtx = null;
  let ttsEnabled = true;
  let lastSpokenCoach = "";

  const ensureAudioContext = async () => {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) {
        return null;
      }
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
    }
    return audioCtx;
  };

  const playDoorChime = async (opening) => {
    const ctx = await ensureAudioContext();
    if (!ctx) {
      return;
    }
    const now = ctx.currentTime;
    const tones = opening ? [880, 1175] : [1175, 880];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.14);
    });
  };

  const sleep = (ms) => {
    return new Promise((resolve) => setTimeout(resolve, ms));
  };

  const playTicketChime = async () => {
    const ctx = await ensureAudioContext();
    if (!ctx) {
      return;
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1320, now);
    osc.frequency.exponentialRampToValueAtTime(1660, now + 0.07);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  };

  const setThrottleHeld = (held) => {
    throttleHeld = held;
    throttleBtn.classList.toggle("active", held);
  };

  const speakCoach = (text) => {
    if (!ttsEnabled || !text || !("speechSynthesis" in window)) {
      return;
    }
    if (text === lastSpokenCoach) {
      return;
    }
    lastSpokenCoach = text;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ko-KR";
    utterance.rate = 0.9;
    utterance.pitch = 1.1;
    utterance.volume = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const setTtsUi = () => {
    ttsBtn.classList.toggle("on", ttsEnabled);
    ttsBtn.textContent = ttsEnabled ? "음성안내 ON" : "음성안내 OFF";
  };
  setTtsUi();
  ttsBtn.onclick = () => {
    ttsEnabled = !ttsEnabled;
    if (!ttsEnabled && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (ttsEnabled) {
      lastSpokenCoach = "";
      speakCoach(coachText.textContent);
    }
    setTtsUi();
  };

  const setCoach = (text) => {
    coachText.textContent = text;
    speakCoach(text);
  };
  throttleBtn.addEventListener("pointerdown", () => setThrottleHeld(true));
  throttleBtn.addEventListener("pointerup", () => setThrottleHeld(false));
  throttleBtn.addEventListener("pointerleave", () => setThrottleHeld(false));
  throttleBtn.addEventListener("pointercancel", () => setThrottleHeld(false));
  window.addEventListener("pointerup", () => setThrottleHeld(false));

  const refreshEconomyHUD = () => {
    moneyValue.textContent = formatWon(money);
    costValue.textContent = formatWon(operatingCost);
    onboardValue.textContent = `${onboardPassengers.length}명`;
    pendingValue.textContent = formatWon(revenueTotal);
  };

  const randomInt = (min, max) => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  };

  const formatWon = (amount) => {
    return `${new Intl.NumberFormat("ko-KR").format(Math.round(amount))}원`;
  };

  const clearWaitingPassengers = () => {
    for (let i = 0; i < waitingPassengers.length; i += 1) {
      waitingPassengers[i].dispose();
    }
    waitingPassengers = [];
  };

  const clearTransferPassengers = () => {
    for (let i = 0; i < transferPassengers.length; i += 1) {
      transferPassengers[i].dispose();
    }
    transferPassengers = [];
  };

  const createPerson = (name, x, z, bodyColor) => {
    const root = new BABYLON.TransformNode(`${name}_root`, scene);
    root.position = new BABYLON.Vector3(x, 0.0, z);

    const skinMat = new BABYLON.StandardMaterial(`${name}_skinMat`, scene);
    skinMat.diffuseColor = new BABYLON.Color3(0.94, 0.79, 0.67);
    const clothMat = new BABYLON.StandardMaterial(`${name}_clothMat`, scene);
    clothMat.diffuseColor = bodyColor || new BABYLON.Color3(0.28, 0.42, 0.62);
    const legMat = new BABYLON.StandardMaterial(`${name}_legMat`, scene);
    legMat.diffuseColor = new BABYLON.Color3(0.16, 0.18, 0.22);

    const body = BABYLON.MeshBuilder.CreateCylinder(
      `${name}_body`,
      { height: 0.62, diameterTop: 0.24, diameterBottom: 0.3 },
      scene
    );
    body.parent = root;
    body.position = new BABYLON.Vector3(0, 0.75, 0);
    body.material = clothMat;

    const head = BABYLON.MeshBuilder.CreateSphere(
      `${name}_head`,
      { diameter: 0.22 },
      scene
    );
    head.parent = root;
    head.position = new BABYLON.Vector3(0, 1.16, 0);
    head.material = skinMat;

    const legL = BABYLON.MeshBuilder.CreateCylinder(
      `${name}_legL`,
      { height: 0.34, diameter: 0.09 },
      scene
    );
    legL.parent = root;
    legL.position = new BABYLON.Vector3(-0.06, 0.28, 0);
    legL.material = legMat;

    const legR = BABYLON.MeshBuilder.CreateCylinder(
      `${name}_legR`,
      { height: 0.34, diameter: 0.09 },
      scene
    );
    legR.parent = root;
    legR.position = new BABYLON.Vector3(0.06, 0.28, 0);
    legR.material = legMat;

    return root;
  };

  const spawnTransferPassenger = (x, z, color) => {
    const person = createPerson(`transferPassenger_${Date.now()}_${Math.random()}`, x, z, color);
    transferPassengers.push(person);
    return person;
  };

  const animatePassenger = async (mesh, toX, toZ, durationMs = 280) => {
    const fromX = mesh.position.x;
    const fromZ = mesh.position.z;
    const start = performance.now();
    while (true) {
      const t = Math.min(1, (performance.now() - start) / durationMs);
      mesh.position.x = BABYLON.Scalar.Lerp(fromX, toX, t);
      mesh.position.z = BABYLON.Scalar.Lerp(fromZ, toZ, t);
      if (t >= 1) {
        break;
      }
      await sleep(16);
    }
  };

  const getBoardingSide = () => {
    return camera.position.z >= trainRoot.position.z ? 1 : -1;
  };

  const createWaitingPassengers = (count, sideOverride) => {
    clearWaitingPassengers();
    const side = sideOverride ?? getBoardingSide();
    const zBase = side * 5.8;
    for (let i = 0; i < count; i += 1) {
      const bodyColor = new BABYLON.Color3(0.2 + Math.random() * 0.5, 0.3 + Math.random() * 0.5, 0.2 + Math.random() * 0.5);
      const p = createPerson(
        `passenger_${currentStation}_${i}_${Date.now()}`,
        stations[currentStation].x - 4 + i * 0.62,
        zBase + side * 0.7,
        bodyColor
      );
      waitingPassengers.push(p);
    }
  };

  const crowdProfiles = {
    low: { label: "여유", colorHex: "#2fbf71", color3: new BABYLON.Color3(0.23, 0.83, 0.49), minBoard: 1, maxBoard: 3 },
    mid: { label: "보통", colorHex: "#f2a93b", color3: new BABYLON.Color3(0.95, 0.68, 0.24), minBoard: 3, maxBoard: 6 },
    high: { label: "혼잡", colorHex: "#eb5d50", color3: new BABYLON.Color3(0.92, 0.36, 0.31), minBoard: 5, maxBoard: 9 },
  };
  const crowdKeys = Object.keys(crowdProfiles);
  const stationCrowd = stations.map(() => {
    return crowdKeys[Math.floor(Math.random() * crowdKeys.length)];
  });
  let nextCrowdShuffleAt = performance.now() + 9000;

  const applyCrowdVisual = (idx) => {
    const crowdKey = stationCrowd[idx];
    const profile = crowdProfiles[crowdKey];
    const visual = stationVisuals[idx];
    if (visual && visual.stopLineMat) {
      visual.stopLineMat.diffuseColor = profile.color3;
    }
    const mapDot = mapStationEls[idx];
    if (mapDot) {
      mapDot.style.background = profile.colorHex;
      mapDot.title = `${stations[idx].name} - ${profile.label}`;
    }
  };

  const applyAllCrowdVisuals = () => {
    for (let i = 0; i < stations.length; i += 1) {
      applyCrowdVisual(i);
    }
  };

  const shuffleCrowdRandomly = () => {
    for (let i = 0; i < stations.length; i += 1) {
      if (Math.random() < 0.55) {
        stationCrowd[i] = crowdKeys[Math.floor(Math.random() * crowdKeys.length)];
      }
    }
    applyAllCrowdVisuals();
  };

  const getRandomDestination = () => {
    const min = direction > 0 ? currentStation + 1 : 0;
    const max = direction > 0 ? stations.length - 1 : currentStation - 1;
    if (min > max) {
      return null;
    }
    return randomInt(min, max);
  };

  const openDoors = async () => {
    if (moving || doorsOpen || isBoardingSequence) {
      return;
    }
    doorsOpen = true;
    setThrottleHeld(false);
    doorBtn.textContent = "문 닫기";
    playDoorChime(true);
    setCoach("역 도착했습니다. 문을 열었어요. 사람이 타는 중이에요.");

    if (servedThisStop) {
      messageLabel.textContent = "이미 이 역의 승하차 처리를 완료했어요.";
      setCoach("이제 문을 닫아 주세요. 그리고 출발해 주세요.");
      return;
    }

    clearTransferPassengers();
    const side = getBoardingSide();
    const platformZ = side * 6.5;
    const trainDoorZ = side * 0.75;
    const trainDoorX = trainRoot.position.x + (direction > 0 ? 0.9 : -0.9);

    let dropCount = 0;
    for (let i = onboardPassengers.length - 1; i >= 0; i -= 1) {
      if (onboardPassengers[i].destIndex === currentStation) {
        onboardPassengers.splice(i, 1);
        dropCount += 1;
      }
    }
    refreshEconomyHUD();

    const visibleDrop = Math.min(dropCount, 6);
    for (let i = 0; i < visibleDrop; i += 1) {
      const person = spawnTransferPassenger(trainDoorX, trainDoorZ, new BABYLON.Color3(0.7, 0.42, 0.35));
      await animatePassenger(
        person,
        trainDoorX - direction * (1 + i * 0.25),
        platformZ - side * 0.4,
        260
      );
      person.dispose();
    }

    const leftSeats = trainCapacity - onboardPassengers.length;
    const crowd = crowdProfiles[stationCrowd[currentStation]];
    if (waitingPassengers.length === 0) {
      createWaitingPassengers(randomInt(crowd.minBoard, crowd.maxBoard), side);
    }
    const boardCount = Math.max(0, Math.min(leftSeats, waitingPassengers.length));
    let boarded = 0;
    isBoardingSequence = true;
    doorBtn.disabled = true;
    actionBtn.disabled = true;
    for (let i = 0; i < boardCount; i += 1) {
      const dest = getRandomDestination();
      if (dest === null) {
        break;
      }
      const fare = farePerPassenger;
      onboardPassengers.push({ destIndex: dest, fare });
      boarded += 1;
      const rider = waitingPassengers.shift();
      if (rider) {
        await animatePassenger(rider, trainDoorX + direction * 0.25, trainDoorZ, 260);
        rider.dispose();
      }
      money += fare;
      revenueTotal += fare;
      refreshEconomyHUD();
      messageLabel.textContent = `문 열림(${crowd.label}): ${dropCount}명 하차, ${boarded}명 탑승 (+1명 = ${formatWon(fare)})`;
      setCoach("사람이 한 명 탔어요. 돈이 올라갔어요! 띠릉");
      await playTicketChime();
      await sleep(220);
    }
    isBoardingSequence = false;
    doorBtn.disabled = false;
    servedThisStop = true;
    messageLabel.textContent = `문 열림 완료(${crowd.label}): ${dropCount}명 하차, ${boarded}명 탑승`;
    setCoach("사람 탑승 완료! 문 닫아 주세요. 출발해 주세요.");
  };

  const closeDoors = () => {
    if (!doorsOpen) {
      return;
    }
    doorsOpen = false;
    doorBtn.textContent = "문 열기";
    messageLabel.textContent = "문 닫힘: 출발할 수 있어요.";
    playDoorChime(false);
    clearWaitingPassengers();
    clearTransferPassengers();
    setCoach("문이 닫혔어요. 이제 출발 버튼을 눌러 주세요.");
  };

  doorBtn.onclick = async () => {
    if (moving || isBoardingSequence) {
      return;
    }
    if (doorsOpen) {
      closeDoors();
    } else {
      await openDoors();
    }
    setStopUI();
  };

  signalMeshes.forEach((signal) => {
    setSignalColor(signal, false);
  });

  const prepareNextTarget = () => {
    let next = currentStation + direction;
    if (next < 0 || next >= stations.length) {
      direction *= -1;
      next = currentStation + direction;
    }
    targetStation = next;
  };

  prepareNextTarget();
  refreshEconomyHUD();
  applyAllCrowdVisuals();

  const setStopUI = () => {
    stationLabel.textContent = stations[currentStation].name;
    doorBtn.disabled = false;
    doorBtn.textContent = doorsOpen ? "문 닫기" : "문 열기";
    const hereCrowd = crowdProfiles[stationCrowd[currentStation]];
    if (!servedThisStop) {
      if (!doorsOpen && !isBoardingSequence && waitingPassengers.length === 0) {
        createWaitingPassengers(randomInt(hereCrowd.minBoard, hereCrowd.maxBoard), getBoardingSide());
      }
      messageLabel.textContent = `정차: 문을 열어 승객을 태우고 내려주세요. (현재 혼잡도: ${hereCrowd.label})`;
      setCoach("역 도착했습니다. 먼저 문 열기를 눌러 주세요.");
    }
    if (currentStation === 0 || currentStation === stations.length - 1) {
      actionBtn.textContent = `${stations[targetStation].name} 방향 출발`;
    } else {
      actionBtn.textContent = `${stations[targetStation].name} 출발`;
    }
    actionBtn.disabled = doorsOpen || !servedThisStop || isBoardingSequence;
    if (!actionBtn.disabled && !moving) {
      setCoach("문 닫기 완료! 출발 버튼을 눌러 주세요.");
    }
    updateMiniMap(trainRoot.position.x);
  };

  setStopUI();

  actionBtn.onclick = () => {
    if (moving || doorsOpen || !servedThisStop || isBoardingSequence) {
      return;
    }

    const runCost = runCostPerDeparture;
    operatingCost += runCost;
    money -= runCost;
    refreshEconomyHUD();

    moving = true;
    doorBtn.disabled = true;
    setCoach("출발했어요! 가속 버튼을 누르고 있으면 더 빨라져요.");
    setTrainHeading(direction, currentSpeed / Math.max(maxRunSpeed, 1));
    const activeSignalX = stations[targetStation].x - 16;
    signalMeshes.forEach((signal) => {
      const isCurrentRouteSignal = Math.abs(signal.x - activeSignalX) < 10;
      setSignalColor(signal, isCurrentRouteSignal);
    });
    messageLabel.textContent = `${stations[targetStation].name}(으)로 이동 중... 가속 버튼을 누르면 빨라져요.`;
    setCoach(`출발! 이동비 ${formatWon(runCostPerDeparture)}을 사용했어요. 다음 역에서 문을 열어 사람을 태워요.`);
    actionBtn.textContent = "이동 중";
    actionBtn.disabled = true;
  };

  scene.onBeforeRenderObservable.add(() => {
    const dt = engine.getDeltaTime() / 1000;
    const now = performance.now();
    if (now >= nextEnvironmentChangeAt) {
      const timeKeys = Object.keys(timeProfiles).filter((k) => k !== currentTimeKey);
      const weatherKeys = Object.keys(weatherProfiles).filter((k) => k !== currentWeatherKey);
      currentTimeKey = timeKeys[randomInt(0, timeKeys.length - 1)];
      currentWeatherKey = weatherKeys[randomInt(0, weatherKeys.length - 1)];
      applyEnvironment();
      updateHeadlights();
      nextEnvironmentChangeAt = now + randomInt(15000, 24000);
    }
    if (now >= nextCrowdShuffleAt) {
      shuffleCrowdRandomly();
      nextCrowdShuffleAt = now + randomInt(8000, 13000);
      if (!moving && !doorsOpen && !servedThisStop) {
        setStopUI();
      }
    }

    if (moving) {
      const goal = stations[targetStation].x;
      const dir = Math.sign(goal - trainRoot.position.x);
      const remaining = Math.abs(goal - trainRoot.position.x);
      const stopLimitedSpeed = Math.sqrt(Math.max(0, 2 * deceleration * remaining));
      const requestedSpeed = throttleHeld ? maxRunSpeed : 0;
      const targetRunSpeed = Math.min(requestedSpeed, stopLimitedSpeed);
      const speedDelta = targetRunSpeed - currentSpeed;
      const accel = speedDelta >= 0 ? acceleration : deceleration;
      const change = Math.sign(speedDelta) * Math.min(Math.abs(speedDelta), accel * dt);
      currentSpeed += change;

      trainRoot.position.x += dir * currentSpeed * dt;
      const speedRatio = Math.min(1, currentSpeed / Math.max(maxRunSpeed, 1));
      travelPhase += dt * (2.2 + speedRatio * 6.5);
      trainRoot.position.y = baseTrainY + Math.sin(travelPhase * 5.4) * 0.007 * speedRatio;
      setTrainHeading(dir, speedRatio);
      messageLabel.textContent = `${stations[targetStation].name}(으)로 이동 중... 속도 ${Math.round(currentSpeed)}km/h`;

      if ((dir > 0 && trainRoot.position.x >= goal) || (dir < 0 && trainRoot.position.x <= goal)) {
        trainRoot.position.x = goal;
        currentSpeed = 0;
        speedValue.textContent = "0";
        moving = false;
        doorsOpen = false;
        servedThisStop = false;
        clearWaitingPassengers();
        clearTransferPassengers();
        setThrottleHeld(false);
        currentStation = targetStation;
        trainRoot.position.y = baseTrainY;
        prepareNextTarget();
        setTrainHeading(direction, 0);

        signalMeshes.forEach((signal) => {
          setSignalColor(signal, false);
        });
        setCoach("다음 역에 도착했어요! 문을 열어 주세요.");
        setStopUI();
      }
    }

    speedValue.textContent = `${Math.round(currentSpeed)}`;
    updateTrainFormation(dt, Math.min(1, currentSpeed / Math.max(maxRunSpeed, 1)));
    updateMiniMap(trainRoot.position.x);

    for (let i = 0; i < flowStrips.length; i += 1) {
      const f = flowStrips[i];
      const s = f.mesh;
      s.position.x += (3.2 + (f.idx % 5) * 0.25) * dt;
      if (s.position.x > f.endX + 8) {
        s.position.x = f.startX - 8;
      }
    }

    if (rainEnabled) {
      for (let i = 0; i < rainDrops.length; i += 1) {
        const d = rainDrops[i];
        d.position.y -= (20 + (i % 5) * 2) * dt;
        d.position.x -= 1.2 * dt;
        if (d.position.y < 0.3) {
          d.position.y = 11 + Math.random() * 16;
          d.position.x = trainRoot.position.x - 35 + Math.random() * 70;
          d.position.z = -24 + Math.random() * 48;
        }
      }
    }

    const inTunnel = tunnels.some((tunnel) => {
      return trainRoot.position.x >= tunnel.startX && trainRoot.position.x <= tunnel.endX;
    });
    updateHeadlights(inTunnel);
    if (inTunnel) {
      scene.fogMode = BABYLON.Scene.FOGMODE_EXP;
      scene.fogColor = new BABYLON.Color3(0.36, 0.39, 0.43);
      scene.fogDensity = 0.009;
    } else if (weatherFogDensity > 0) {
      scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
      scene.fogColor = weatherFogColor;
      scene.fogDensity = weatherFogDensity;
    } else {
      scene.fogMode = BABYLON.Scene.FOGMODE_NONE;
    }

    camera.target = BABYLON.Vector3.Lerp(camera.target, trainRoot.position.add(new BABYLON.Vector3(0, 1.4, 0)), 0.05);
    const wantedRadius = !moving && (doorsOpen || isBoardingSequence) ? stationFocusRadius : defaultCameraRadius;
    camera.radius = BABYLON.Scalar.Lerp(camera.radius, wantedRadius, 0.08);

    if (!moving) {
      camera.alpha += 0.002;
    }
  });

  return scene;
};

createScene().then((scene) => {
  engine.runRenderLoop(() => {
    scene.render();
  });
});

window.addEventListener("resize", () => {
  engine.resize();
});
