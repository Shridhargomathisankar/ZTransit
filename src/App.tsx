import { useCallback, useEffect, useState } from 'react';
import { Clock, Map as MapIcon, Navigation, Radio, Route } from 'lucide-react';
import { Navbar } from './components/Navbar.tsx';
import { TransitMap3D } from './components/TransitMap3D.tsx';
import { RouteExplorer } from './components/RouteExplorer.tsx';
import { StopSchedules } from './components/StopSchedules.tsx';
import { JourneyPlanner } from './components/JourneyPlanner.tsx';
import { TripBudgetPlanner } from './components/TripBudgetPlanner.tsx';
import { LiveTracker } from './components/LiveTracker.tsx';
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

const TABS: { id: ActiveTab; label: string; icon: typeof Route }[] = [
  { id: 'routes', label: 'Routes', icon: Route },
  { id: 'stops', label: 'Schedules', icon: Clock },
  { id: 'journey', label: 'Journey', icon: Navigation },
  { id: 'live', label: 'Live Bus', icon: Radio },
];

export default function App() {
  const [appMode, setAppMode] = useState<AppMode>('transit');
  const [source, setSource] = useState<DataSource>('chennai');
  const [activeTab, setActiveTab] = useState<ActiveTab>('routes');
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

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (tab !== 'journey') setSelectedJourney(null);
    if (tab !== 'live') setLiveVehicles([]);
    if (tab !== 'routes') setRoutePolylines([]);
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
    setActiveTab('stops');
  }, []);

  const handleFocusVehicle = useCallback((vehicle: LiveVehicle) => {
    setFocusedPoint([vehicle.lat, vehicle.lon]);
  }, []);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50">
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

      {/* Split-Screen Main Workspace */}
      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left Control Panel */}
        <aside className="flex h-[54%] w-full flex-col border-b border-slate-200 bg-white lg:h-full lg:w-[440px] lg:shrink-0 lg:border-b-0 lg:border-r">
          {appMode === 'transit' ? (
            <>
              {/* Original 4-Tab Local Transit Bar */}
              <nav
                className="grid grid-cols-4 gap-1 border-b border-slate-200 bg-slate-50/70 p-2"
                aria-label="Transit Tools"
              >
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleTabChange(tab.id)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition ${
                        active
                          ? 'bg-white text-red-600 shadow-xs ring-1 ring-slate-200'
                          : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="min-h-0 flex-1 overflow-hidden p-3.5">
                {activeTab === 'routes' && (
                  <RouteExplorer
                    source={source}
                    onApiMeta={recordApiMeta}
                    onRouteLoaded={handleRouteLoaded}
                    onFocusStop={handleFocusStop}
                    onViewStopSchedule={handleViewStopSchedule}
                  />
                )}

                {activeTab === 'stops' && (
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
                )}

                {activeTab === 'journey' && (
                  <JourneyPlanner
                    source={source}
                    onApiMeta={recordApiMeta}
                    onJourneySelected={handleJourneySelected}
                  />
                )}

                {activeTab === 'live' && (
                  <LiveTracker
                    source={source}
                    onApiMeta={recordApiMeta}
                    onLiveDataLoaded={handleLiveDataLoaded}
                    onFocusVehicle={handleFocusVehicle}
                  />
                )}
              </div>
            </>
          ) : (
            <div className="min-h-0 flex-1 overflow-hidden p-3.5">
              <TripBudgetPlanner
                source={source}
                onApiMeta={recordApiMeta}
                onModeSelected={handleBudgetModeSelected}
              />
            </div>
          )}
        </aside>

        {/* Right Interactive 3D WebGL Map */}
        <section className="relative min-h-[520px] flex-1">
          <TransitMap3D
            center={defaultCenter}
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

          {/* Dynamic Active Network Badge */}
          <div className="pointer-events-none absolute left-3 top-3 z-20 hidden items-center gap-2 rounded-xl border border-white/20 bg-slate-900/85 px-3 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md sm:inline-flex">
            <MapIcon className="h-3.5 w-3.5 text-emerald-400" />
            <span>
              {appMode === 'planner'
                ? 'ZTransit Trip Planner (Pan-India)'
                : source === 'chennai'
                  ? 'Chennai Transit 3D'
                  : 'Demo: TfL Live 3D'}
            </span>
          </div>
        </section>
      </main>

      {/* Collapsible Live API Inspector Drawer */}
      <ApiInspector
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        history={apiHistory}
      />
    </div>
  );
}
