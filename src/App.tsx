import { useCallback, useEffect, useState } from 'react';
import { Clock, Map as MapIcon, Navigation, Radio, Route } from 'lucide-react';
import { Navbar } from './components/Navbar.tsx';
import { TransitMap } from './components/TransitMap.tsx';
import { RouteExplorer } from './components/RouteExplorer.tsx';
import { StopSchedules } from './components/StopSchedules.tsx';
import { JourneyPlanner } from './components/JourneyPlanner.tsx';
import { LiveTracker } from './components/LiveTracker.tsx';
import { ApiInspector } from './components/ApiInspector.tsx';
import { fetchHealth } from './services/transitApi.ts';
import type {
  ActiveTab,
  ApiMeta,
  DataSource,
  HealthStatus,
  JourneyOption,
  LiveVehicle,
  RouteDetails,
  TransitStop,
} from './types/transit.ts';

const TABS: { id: ActiveTab; label: string; icon: typeof Route }[] = [
  { id: 'routes', label: 'Routes', icon: Route },
  { id: 'stops', label: 'Schedules', icon: Clock },
  { id: 'journey', label: 'Journey', icon: Navigation },
  { id: 'live', label: 'Live Bus', icon: Radio },
];

export default function App() {
  const [source, setSource] = useState<DataSource>('chennai');
  const [activeTab, setActiveTab] = useState<ActiveTab>('routes');
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [apiHistory, setApiHistory] = useState<ApiMeta[]>([]);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  // Map overlay & geolocation state
  const [mapStops, setMapStops] = useState<TransitStop[]>([]);
  const [routePolylines, setRoutePolylines] = useState<[number, number][][]>([]);
  const [selectedJourney, setSelectedJourney] = useState<JourneyOption | null>(null);
  const [liveVehicles, setLiveVehicles] = useState<LiveVehicle[]>([]);
  const [focusedPoint, setFocusedPoint] = useState<[number, number] | null>(null);
  const [selectedStop, setSelectedStop] = useState<TransitStop | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);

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

  const handleSourceChange = (nextSource: DataSource) => {
    setSource(nextSource);
    setMapStops([]);
    setRoutePolylines([]);
    setSelectedJourney(null);
    setLiveVehicles([]);
    setSelectedStop(null);
    setUserLocation(null);
    setLocationNote(null);
    setFocusedPoint(nextSource === 'chennai' ? [13.0827, 80.2707] : [51.5074, -0.1278]);
  };

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (tab !== 'journey') setSelectedJourney(null);
    if (tab !== 'live') setLiveVehicles([]);
    if (tab !== 'routes') setRoutePolylines([]);
  };

  const handleLocateUser = useCallback(() => {
    const fallbackCoords: [number, number] =
      source === 'chennai' ? [13.0827, 80.2707] : [51.5074, -0.1278];
    const fineTuneNote =
      'Location detected — drag the blue pin or click the map to fine-tune your exact spot.';

    setSelectedStop(null);
    setActiveTab('stops');

    if (!navigator.geolocation) {
      setUserLocation(fallbackCoords);
      setLocationNote(fineTuneNote);
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(coords);
        setLocationNote(fineTuneNote);
        setLocating(false);
      },
      () => {
        setUserLocation(fallbackCoords);
        setLocationNote(fineTuneNote);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  }, [source]);

  const handleUserLocationChange = useCallback((coords: [number, number]) => {
    setSelectedStop(null);
    setActiveTab('stops');
    setUserLocation(coords);
    setLocationNote(
      'Location detected — drag the blue pin or click the map to fine-tune your exact spot.'
    );
  }, []);

  const handleRouteLoaded = useCallback((details: RouteDetails) => {
    setSelectedJourney(null);
    setLiveVehicles([]);
    setMapStops(details.stops);
    setRoutePolylines(details.geometry);
  }, []);

  const handleStopsLoaded = useCallback((stops: TransitStop[]) => {
    setSelectedJourney(null);
    setLiveVehicles([]);
    setRoutePolylines([]);
    setMapStops(stops);
  }, []);

  const handleJourneySelected = useCallback((journey: JourneyOption | null) => {
    setMapStops([]);
    setRoutePolylines([]);
    setLiveVehicles([]);
    setSelectedJourney(journey);
  }, []);

  const handleLiveDataLoaded = useCallback(
    (payload: { vehicles: LiveVehicle[]; routeDetails: RouteDetails | null }) => {
      setSelectedJourney(null);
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

  const defaultCenter: [number, number] =
    source === 'chennai' ? [13.0827, 80.2707] : [51.5074, -0.1278];

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50">
      <Navbar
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
        <aside className="flex h-[54%] w-full flex-col border-b border-slate-200 bg-white lg:h-full lg:w-[430px] lg:shrink-0 lg:border-b-0 lg:border-r">
          {/* Mode Tabs */}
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

          {/* Active Panel Body */}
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
                locating={locating}
                locationNote={locationNote}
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
        </aside>

        {/* Right Interactive Leaflet Map */}
        <section className="relative min-h-0 flex-1">
          <TransitMap
            center={defaultCenter}
            stops={mapStops}
            routePolylines={routePolylines}
            journey={selectedJourney}
            liveVehicles={liveVehicles}
            focusedPoint={focusedPoint}
            userLocation={userLocation}
            selectedStopId={selectedStop?.id || null}
            onSelectStop={handleViewStopSchedule}
            onLocateMe={handleLocateUser}
            onUserLocationChange={handleUserLocationChange}
          />

          {/* Dynamic Active Network Badge */}
          <div className="pointer-events-none absolute left-3 top-3 z-[400] hidden items-center gap-2 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-md backdrop-blur-xs sm:inline-flex">
            <MapIcon className="h-3.5 w-3.5 text-red-600" />
            <span>
              {source === 'chennai' ? 'Chennai Transit Network' : 'Demo: TfL Live Network'}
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
