import { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { TransitMap3D } from './components/TransitMap3D.tsx';
import { HomeDashboard } from './components/HomeDashboard.tsx';
import { RouteExplorer } from './components/RouteExplorer.tsx';
import { StopSchedules } from './components/StopSchedules.tsx';
import { JourneyPlanner } from './components/JourneyPlanner.tsx';
import { TripBudgetPlanner } from './components/TripBudgetPlanner.tsx';
import { LiveTracker } from './components/LiveTracker.tsx';
import { MetroTrainsPanel } from './components/MetroTrainsPanel.tsx';
import { SettingsPanel } from './components/SettingsPanel.tsx';
import { LiveTickerBar } from './components/LiveTickerBar.tsx';
import { ApiInspector } from './components/ApiInspector.tsx';
import { useAccurateLocation } from './hooks/useAccurateLocation.ts';
import { fetchHealth } from './services/transitApi.ts';
import type {
  ActiveTab,
  ApiMeta,
  AppMode,
  DataSource,
  HealthStatus,
  JourneyOption,
  LiveVehicle,
  RouteDetails,
  TransitStop,
  TripModeOption,
} from './types/transit.ts';

export default function App() {
  const [appMode, setAppMode] = useState<AppMode>('transit');
  const [source, setSource] = useState<DataSource>('chennai');
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [apiHistory, setApiHistory] = useState<ApiMeta[]>([]);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  // Map overlay state
  const [mapStops, setMapStops] = useState<TransitStop[]>([]);
  const [routePolylines, setRoutePolylines] = useState<[number, number][][]>([]);
  const [selectedJourney, setSelectedJourney] = useState<JourneyOption | null>(null);
  const [selectedBudgetMode, setSelectedBudgetMode] = useState<TripModeOption | null>(null);
  const [liveVehicles, setLiveVehicles] = useState<LiveVehicle[]>([]);
  const [focusedPoint, setFocusedPoint] = useState<[number, number] | null>(null);
  const [selectedStop, setSelectedStop] = useState<TransitStop | null>(null);

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => {
        // Health endpoint unavailable until server boots
      });
  }, []);

  const recordApiMeta = useCallback((meta: ApiMeta) => {
    setApiHistory((prev) => [meta, ...prev].slice(0, 15));
  }, []);

  const defaultCenter: [number, number] =
    appMode === 'planner'
      ? [13.0827, 80.2707]
      : source === 'chennai'
        ? [13.0827, 80.2707]
        : [51.5074, -0.1278];

  const {
    coords: userLocation,
    accuracyMeters: userAccuracyMeters,
    areaLabel: userAreaLabel,
    locating,
    diagnosticToast,
    isManualPin,
    locate: triggerAccurateLocate,
    setManualLocation,
    resetLocation,
  } = useAccurateLocation({
    fallbackCoords: defaultCenter,
    onApiMeta: recordApiMeta,
  });

  const handleAppModeChange = (nextMode: AppMode) => {
    setAppMode(nextMode);
    setMapStops([]);
    setRoutePolylines([]);
    setSelectedJourney(null);
    setSelectedBudgetMode(null);
    setLiveVehicles([]);
    setSelectedStop(null);
    resetLocation();
  };

  const handleSourceChange = (nextSource: DataSource) => {
    setSource(nextSource);
    setMapStops([]);
    setRoutePolylines([]);
    setSelectedJourney(null);
    setSelectedBudgetMode(null);
    setLiveVehicles([]);
    setSelectedStop(null);
    resetLocation();
    setFocusedPoint(nextSource === 'chennai' ? [13.0827, 80.2707] : [51.5074, -0.1278]);
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setAppMode('transit');
    setActiveTab(tab);
    if (tab !== 'journey') setSelectedJourney(null);
    if (tab !== 'live') setLiveVehicles([]);
    if (tab !== 'routes' && tab !== 'metro') setRoutePolylines([]);
    if (tab !== 'home') setSelectedBudgetMode(null);
  };

  const handleLocateUser = useCallback(() => {
    setAppMode('transit');
    setSelectedStop(null);
    setActiveTab('stops');
    triggerAccurateLocate();
  }, [triggerAccurateLocate]);

  const handleUserLocationChange = useCallback(
    (coords: [number, number]) => {
      setAppMode('transit');
      setSelectedStop(null);
      setActiveTab('stops');
      setManualLocation(coords);
    },
    [setManualLocation]
  );

  const handleRouteLoaded = useCallback((details: RouteDetails) => {
    setSelectedJourney(null);
    setSelectedBudgetMode(null);
    setLiveVehicles([]);
    setMapStops(details.stops);
    setRoutePolylines(details.geometry);
  }, []);

  const handleStopsLoaded = useCallback((stops: TransitStop[]) => {
    setSelectedJourney(null);
    setSelectedBudgetMode(null);
    setLiveVehicles([]);
    setRoutePolylines([]);
    setMapStops(stops);
  }, []);

  const handleJourneySelected = useCallback((journey: JourneyOption | null) => {
    setMapStops([]);
    setRoutePolylines([]);
    setSelectedBudgetMode(null);
    setLiveVehicles([]);
    setSelectedJourney(journey);
  }, []);

  const handleBudgetModeSelected = useCallback((mode: TripModeOption | null) => {
    setMapStops([]);
    setRoutePolylines([]);
    setSelectedJourney(null);
    setLiveVehicles([]);
    setSelectedBudgetMode(mode);
  }, []);

  const handleLiveDataLoaded = useCallback(
    (payload: { vehicles: LiveVehicle[]; routeDetails: RouteDetails | null }) => {
      setSelectedJourney(null);
      setSelectedBudgetMode(null);
      setLiveVehicles(payload.vehicles);
      setMapStops(payload.routeDetails?.stops || []);
      setRoutePolylines(payload.routeDetails?.geometry || []);
    },
    []
  );

  const handleFocusStop = useCallback((stop: TransitStop) => {
    setSelectedStop(stop);
    setFocusedPoint([stop.lat, stop.lon]);
  }, []);

  const handleViewStopSchedule = useCallback((stop: TransitStop) => {
    setSelectedStop(stop);
    setFocusedPoint([stop.lat, stop.lon]);
    setAppMode('transit');
    setActiveTab('stops');
  }, []);

  const handleFocusVehicle = useCallback((vehicle: LiveVehicle) => {
    setFocusedPoint([vehicle.lat, vehicle.lon]);
  }, []);

  const mapNode = (
    <TransitMap3D
      center={defaultCenter}
      source={source}
      stops={mapStops}
      routePolylines={routePolylines}
      journey={selectedJourney}
      budgetMode={selectedBudgetMode}
      liveVehicles={liveVehicles}
      focusedPoint={focusedPoint}
      userLocation={userLocation}
      userAreaLabel={userAreaLabel}
      userAccuracyMeters={userAccuracyMeters}
      selectedStopId={selectedStop?.id || null}
      onSelectStop={handleViewStopSchedule}
      onLocateMe={handleLocateUser}
      onLocationChange={handleUserLocationChange}
    />
  );

  const showHomeDashboard = appMode === 'transit' && activeTab === 'home';

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-gradient-to-br from-slate-100 via-blue-50/75 to-indigo-100/65 pb-16 md:h-screen md:overflow-hidden md:pb-0">
      <Navbar
        appMode={appMode}
        onAppModeChange={handleAppModeChange}
        source={source}
        onSourceChange={handleSourceChange}
        inspectorOpen={inspectorOpen}
        onToggleInspector={() => setInspectorOpen((v) => !v)}
        latestMeta={apiHistory[0] || null}
        health={health}
      />

      {/* Main Responsive Workspace */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col gap-3 p-3 sm:p-4">
        <div className="flex min-h-0 flex-1 flex-col gap-3 md:flex-row">
          {/* Left Soft-Glass Sidebar (Desktop) & Bottom Bar (Mobile) */}
          <Sidebar
            appMode={appMode}
            activeTab={activeTab}
            onSelectTab={handleSelectTab}
            onSelectPlanner={() => handleAppModeChange('planner')}
            onToggleInspector={() => setInspectorOpen((v) => !v)}
          />

          {/* Main Content Area */}
          {showHomeDashboard ? (
            <HomeDashboard
              source={source}
              onApiMeta={recordApiMeta}
              onModeSelected={handleBudgetModeSelected}
              onOpenTripPlanner={() => handleAppModeChange('planner')}
              mapSlot={mapNode}
            />
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-3 md:flex-row">
              {/* Interactive Map (First on Mobile at 40vh, Right/Center on Desktop) */}
              <div className="order-1 h-[40vh] min-h-[260px] md:order-2 md:h-full md:flex-1">
                {mapNode}
              </div>

              {/* Active Feature Panel */}
              <section className="order-2 flex min-h-0 w-full flex-col overflow-hidden rounded-3xl border border-white/80 bg-white/85 p-3.5 shadow-[0_12px_36px_-12px_rgba(30,58,138,0.14)] backdrop-blur-xl md:order-1 md:h-full md:w-[390px] md:shrink-0 xl:w-[430px]">
                {appMode === 'planner' ? (
                  <TripBudgetPlanner
                    source={source}
                    onApiMeta={recordApiMeta}
                    onModeSelected={handleBudgetModeSelected}
                  />
                ) : activeTab === 'routes' ? (
                  <RouteExplorer
                    source={source}
                    onApiMeta={recordApiMeta}
                    onRouteLoaded={handleRouteLoaded}
                    onFocusStop={handleFocusStop}
                    onViewStopSchedule={handleViewStopSchedule}
                  />
                ) : activeTab === 'stops' ? (
                  <StopSchedules
                    source={source}
                    preselectedStop={selectedStop}
                    userLocation={userLocation}
                    userAreaLabel={userAreaLabel}
                    userAccuracyMeters={userAccuracyMeters}
                    isManualPin={isManualPin}
                    locating={locating}
                    diagnosticToast={diagnosticToast}
                    onUseCurrentLocation={handleLocateUser}
                    onApiMeta={recordApiMeta}
                    onStopsLoaded={handleStopsLoaded}
                    onFocusStop={handleFocusStop}
                  />
                ) : activeTab === 'journey' ? (
                  <JourneyPlanner
                    source={source}
                    onApiMeta={recordApiMeta}
                    onJourneySelected={handleJourneySelected}
                  />
                ) : activeTab === 'live' ? (
                  <LiveTracker
                    source={source}
                    onApiMeta={recordApiMeta}
                    onLiveDataLoaded={handleLiveDataLoaded}
                    onFocusVehicle={handleFocusVehicle}
                  />
                ) : activeTab === 'metro' ? (
                  <MetroTrainsPanel
                    source={source}
                    onHighlightCorridor={handleRouteLoaded}
                  />
                ) : (
                  <SettingsPanel
                    source={source}
                    onSourceChange={handleSourceChange}
                    inspectorOpen={inspectorOpen}
                    onToggleInspector={() => setInspectorOpen((v) => !v)}
                    onLocateMe={handleLocateUser}
                  />
                )}
              </section>
            </div>
          )}
        </div>

        {/* Bottom Live Ticker Bar + FAB */}
        <LiveTickerBar
          source={source}
          onQuickAction={handleLocateUser}
          onOpenInspector={() => setInspectorOpen((v) => !v)}
        />
      </div>

      {/* Collapsible Live API Inspector Drawer */}
      <ApiInspector
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        history={apiHistory}
      />
    </div>
  );
}
