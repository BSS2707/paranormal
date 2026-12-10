import React, { useMemo, useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Compass,
  Search,
  X,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  RotateCcw,
  Layers,
} from 'lucide-react';
import L from 'leaflet';
import { INDIA_STATES_DATA, REGIONS } from '../data/indiaMapData.js';
import { destinations } from '../data.js';
import { allParanormalLocations } from '../data/allParanormalLocations.js';
import { StateDetailsPanel } from './StateDetailsPanel.jsx';
import { getEnrichedLocationDetails } from '../data/locationDetailsEnricher.js';
import './IndiaHauntedMap.css';

const top10MapCategories = {
  Fort: 'Haunted Forts',
  Coast: 'Haunted Beaches',
  Village: 'Abandoned Villages',
  Forest: 'Haunted Forests',
  'Industrial ruins': 'Historical Mystery Sites',
  Stepwell: 'Mysterious Buildings',
  Landscape: 'Historical Mystery Sites',
  'Film & culture': 'Paranormal Folklore Locations',
  Palace: 'Mysterious Buildings',
};

// Unified list of all paranormal locations across India (preserving every record)
export const allCombinedLocations = [
  ...destinations.map((destination) => ({
    id: destination.id,
    name: destination.name,
    state: destination.state,
    location: destination.location,
    region: destination.region,
    category: top10MapCategories[destination.category] || 'Paranormal Folklore Locations',
    coordinates: destination.coordinates,
    image: destination.image,
    imageAlt: destination.imageAlt,
    description: destination.history,
    folklore: destination.legend,
    sources: destination.imageCredit
      ? [{ label: `Photo: ${destination.imageCredit.source}`, url: destination.imageCredit.url }]
      : [],
    isTop10: true,
    rank: destination.rank,
  })),
  ...allParanormalLocations.map((location) => ({
    ...location,
    isTop10: false,
    rank: null,
  })),
];

const TILE_PROVIDERS = {
  street: {
    label: 'Street Atlas',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
  terrain: {
    label: 'Terrain',
    url: 'https://tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution:
      'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | Style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
    maxZoom: 17,
  },
  night: {
    label: 'Night Mode',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  },
};

const GEOJSON_URLS = [
  'https://cdn.jsdelivr.net/gh/geohacker/india@master/state/india_state.geojson',
  'https://raw.githubusercontent.com/geohacker/india/master/state/india_state.geojson',
  'https://cdn.jsdelivr.net/gh/udit-001/india-maps-data@main/geojson/india.geojson',
];

function normalizeStateName(raw) {
  if (!raw) return '';
  const s = String(raw).toLowerCase().trim().replace(/&/g, 'and');
  if (s === 'orissa') return 'odisha';
  if (s === 'uttaranchal') return 'uttarakhand';
  if (s.includes('daman') || s.includes('diu') || s.includes('dadra')) {
    return 'dadra and nagar haveli and daman and diu';
  }
  if (s.includes('andaman')) return 'andaman and nicobar islands';
  if (s.includes('jammu')) return 'jammu and kashmir';
  if (s.includes('ladakh')) return 'ladakh';
  return s;
}

// Spatial grid clustering for clean performance at country-wide zoom levels
function clusterLocations(locations, zoom) {
  if (zoom >= 7) {
    return locations.map((loc) => ({ type: 'single', loc }));
  }
  const cellSize = zoom <= 4.5 ? 2.6 : zoom <= 5.5 ? 1.5 : 0.85;
  const buckets = new Map();

  locations.forEach((loc) => {
    const [lat, lng] = loc.coordinates;
    const key = `${Math.floor(lat / cellSize)}:${Math.floor(lng / cellSize)}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(loc);
  });

  const result = [];
  buckets.forEach((items) => {
    if (items.length === 1) {
      result.push({ type: 'single', loc: items[0] });
    } else {
      const avgLat = items.reduce((s, i) => s + i.coordinates[0], 0) / items.length;
      const avgLng = items.reduce((s, i) => s + i.coordinates[1], 0) / items.length;
      result.push({
        type: 'cluster',
        latLng: [avgLat, avgLng],
        items,
        hasTop10: items.some((i) => i.isTop10),
      });
    }
  });
  return result;
}

export function IndiaStateMapExplorer({ initialSelectedState = null, isFullScreen = false }) {
  const navigate = useNavigate();
  const [selectedState, setSelectedState] = useState(initialSelectedState);
  const [regionFilter, setRegionFilter] = useState('All India');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'featured' | 'documented'
  const [mapStyle, setMapStyle] = useState('street'); // 'street' | 'terrain' | 'night'
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);
  const [currentZoom, setCurrentZoom] = useState(4.7);
  const dossierRef = useRef(null);

  useEffect(() => {
    setVisibleCount(12);
  }, [selectedState, regionFilter, typeFilter, searchQuery]);

  const mapElementRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersGroupRef = useRef(null);
  const markerByIdRef = useRef(new Map());
  const stateBadgesGroupRef = useRef(null);
  const stateLayersRef = useRef(new Map());
  const activeGeoLayerRef = useRef(null);

  // Group locations by state
  const placesByState = useMemo(() => {
    const map = new Map();
    INDIA_STATES_DATA.forEach((s) => map.set(s.name, []));
    allCombinedLocations.forEach((loc) => {
      if (!map.has(loc.state)) map.set(loc.state, []);
      map.get(loc.state).push(loc);
    });
    return map;
  }, []);

  // Locations filtered by region & type filter
  const mapFilteredLocations = useMemo(() => {
    return allCombinedLocations.filter((loc) => {
      const matchesRegion = regionFilter === 'All India' || loc.region === regionFilter;
      const matchesType =
        typeFilter === 'all' ||
        (typeFilter === 'featured' && loc.isTop10) ||
        (typeFilter === 'documented' && !loc.isTop10);
      return matchesRegion && matchesType;
    });
  }, [regionFilter, typeFilter]);

  // Search autocomplete results across places & states
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const matchedPlaces = allCombinedLocations
      .filter(
        (loc) =>
          loc.name.toLowerCase().includes(q) ||
          loc.state.toLowerCase().includes(q) ||
          (loc.location || '').toLowerCase().includes(q) ||
          (loc.region || '').toLowerCase().includes(q)
      )
      .slice(0, 7)
      .map((loc) => ({ kind: 'place', item: loc }));

    const matchedStates = INDIA_STATES_DATA.filter(
      (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    )
      .slice(0, 4)
      .map((s) => ({ kind: 'state', item: s }));

    return [...matchedStates, ...matchedPlaces].slice(0, 9);
  }, [searchQuery]);

  // Filtered states for quick pill list
  const filteredStates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return INDIA_STATES_DATA.filter((state) => {
      const matchesRegion = regionFilter === 'All India' || state.region === regionFilter;
      const matchesSearch =
        !q || state.name.toLowerCase().includes(q) || state.code.toLowerCase().includes(q);
      return matchesRegion && matchesSearch;
    });
  }, [regionFilter, searchQuery]);

  // Current places to display in dossier & state panel
  const displayPlaces = useMemo(() => {
    if (selectedState) {
      return (placesByState.get(selectedState) || []).filter((loc) => {
        if (typeFilter === 'featured') return loc.isTop10;
        if (typeFilter === 'documented') return !loc.isTop10;
        return true;
      });
    }
    const q = searchQuery.trim().toLowerCase();
    return mapFilteredLocations.filter((loc) => {
      if (!q) return true;
      return (
        loc.name.toLowerCase().includes(q) ||
        loc.state.toLowerCase().includes(q) ||
        (loc.location || '').toLowerCase().includes(q) ||
        (loc.category || '').toLowerCase().includes(q)
      );
    });
  }, [selectedState, placesByState, mapFilteredLocations, typeFilter, searchQuery]);

  const selectedStateMeta = useMemo(() => {
    if (!selectedState) return null;
    return INDIA_STATES_DATA.find((s) => s.name === selectedState);
  }, [selectedState]);

  const highlightStateOnMap = useCallback((stateName) => {
    const map = mapInstanceRef.current;
    if (!map || !stateName) return;

    if (activeGeoLayerRef.current) {
      activeGeoLayerRef.current.setStyle({
        color: '#6d28d9',
        weight: 1.3,
        fillColor: 'rgba(109, 40, 217, 0.08)',
        fillOpacity: 0.08,
      });
      activeGeoLayerRef.current = null;
    }

    const normalized = normalizeStateName(stateName);
    const layer = stateLayersRef.current.get(normalized);
    if (layer) {
      layer.setStyle({
        color: '#C1121F',
        weight: 2.6,
        fillColor: 'rgba(193, 18, 31, 0.22)',
        fillOpacity: 0.22,
      });
      layer.bringToFront();
      activeGeoLayerRef.current = layer;
      try {
        map.flyToBounds(layer.getBounds(), { padding: [45, 45], maxZoom: 8, duration: 0.75 });
      } catch {
        // Fallback
      }
    } else {
      const stateMeta = INDIA_STATES_DATA.find((s) => s.name === stateName);
      if (stateMeta) {
        map.flyTo(stateMeta.latLng, stateMeta.zoom, { duration: 0.75 });
      }
    }
  }, []);

  const selectState = useCallback(
    (stateName) => {
      setSelectedState(stateName);
      highlightStateOnMap(stateName);
    },
    [highlightStateOnMap]
  );

  const focusPlaceOnMap = useCallback(
    (place) => {
      const map = mapInstanceRef.current;
      if (!map || !place) return;
      setSelectedState(place.state);
      map.flyTo(place.coordinates, 10, { duration: 0.85 });
      window.setTimeout(() => {
        const marker = markerByIdRef.current.get(place.id);
        if (marker) marker.openPopup();
      }, 900);
    },
    []
  );

  const resetAllIndiaView = useCallback(() => {
    setSelectedState(null);
    setSearchQuery('');
    setRegionFilter('All India');
    setTypeFilter('all');
    if (activeGeoLayerRef.current) {
      activeGeoLayerRef.current.setStyle({
        color: '#6d28d9',
        weight: 1.3,
        fillColor: 'rgba(109, 40, 217, 0.08)',
        fillOpacity: 0.08,
      });
      activeGeoLayerRef.current = null;
    }
    mapInstanceRef.current?.flyTo([22.8, 79.5], 4.7, { duration: 0.75 });
  }, []);

  // Initialize Leaflet Map once
  useEffect(() => {
    const mapElement = mapElementRef.current;
    if (!mapElement) return undefined;

    if (mapElement._leaflet_id) mapElement._leaflet_id = null;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapElement, {
      zoomControl: false,
      scrollWheelZoom: true,
      preferCanvas: true,
      minZoom: 4,
      maxZoom: 18,
      maxBounds: [
        [5.0, 65.0],
        [38.5, 99.0],
      ],
    }).setView([22.8, 79.5], 4.7);

    mapInstanceRef.current = map;

    const provider = TILE_PROVIDERS.street;
    tileLayerRef.current = L.tileLayer(provider.url, {
      attribution: provider.attribution,
      maxZoom: provider.maxZoom,
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const stateBadgesGroup = L.layerGroup().addTo(map);
    stateBadgesGroupRef.current = stateBadgesGroup;

    const markersGroup = L.layerGroup().addTo(map);
    markersGroupRef.current = markersGroup;

    // Interactive state badges
    INDIA_STATES_DATA.forEach((state) => {
      const count = (placesByState.get(state.name) || []).length;
      const stateBadgeIcon = L.divIcon({
        className: 'map-state-pill-wrap',
        html: `<div class="map-state-pill">
          <span class="pill-code">${state.code}</span>
          <span class="pill-title">${state.name}</span>
          <span class="pill-badge">${count}</span>
        </div>`,
        iconSize: [120, 26],
        iconAnchor: [60, 13],
      });

      const badgeMarker = L.marker(state.latLng, {
        icon: stateBadgeIcon,
        zIndexOffset: 150,
      }).addTo(stateBadgesGroup);

      badgeMarker.on('click', () => {
        selectState(state.name);
      });
    });

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    // Fetch India State boundaries GeoJSON
    const abortController = new AbortController();
    const fetchGeoJSON = async () => {
      for (const url of GEOJSON_URLS) {
        try {
          const res = await fetch(url, { signal: abortController.signal });
          if (!res.ok) continue;
          const geojson = await res.json();

          L.geoJSON(geojson, {
            interactive: true,
            style: {
              color: '#6d28d9',
              weight: 1.3,
              fillColor: 'rgba(109, 40, 217, 0.08)',
              fillOpacity: 0.08,
            },
            onEachFeature(feature, layer) {
              const rawName =
                feature.properties?.NAME_1 ||
                feature.properties?.NAME ||
                feature.properties?.st_nm ||
                feature.properties?.name ||
                '';

              const norm = normalizeStateName(rawName);
              if (norm) stateLayersRef.current.set(norm, layer);

              const matchedState = INDIA_STATES_DATA.find(
                (s) => normalizeStateName(s.name) === norm
              );
              const displayName = matchedState ? matchedState.name : rawName;
              const count = (placesByState.get(displayName) || []).length;

              layer.bindTooltip(
                `<div class="geo-tooltip"><b>${displayName}</b><span>${count} Paranormal ${count === 1 ? 'Site' : 'Sites'}</span></div>`,
                { sticky: true, className: 'state-proper-tooltip' }
              );

              layer.on('mouseover', () => {
                if (layer !== activeGeoLayerRef.current) {
                  layer.setStyle({
                    color: '#C1121F',
                    weight: 2.2,
                    fillColor: 'rgba(139, 92, 246, 0.2)',
                    fillOpacity: 0.2,
                  });
                }
              });

              layer.on('mouseout', () => {
                if (layer !== activeGeoLayerRef.current) {
                  layer.setStyle({
                    color: '#6d28d9',
                    weight: 1.3,
                    fillColor: 'rgba(109, 40, 217, 0.08)',
                    fillOpacity: 0.08,
                  });
                }
              });

              layer.on('click', () => {
                selectState(displayName);
              });
            },
          }).addTo(map);

          if (initialSelectedState) {
            highlightStateOnMap(initialSelectedState);
          }
          break;
        } catch (err) {
          if (err.name === 'AbortError') return;
        }
      }
    };

    fetchGeoJSON();

    map.whenReady(() => map.invalidateSize());
    const t1 = setTimeout(() => map.invalidateSize(), 100);
    const t2 = setTimeout(() => map.invalidateSize(), 350);

    const resizeObserver = new ResizeObserver(() => map.invalidateSize());
    resizeObserver.observe(mapElement);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      abortController.abort();
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      markersGroupRef.current = null;
      markerByIdRef.current.clear();
      stateBadgesGroupRef.current = null;
      stateLayersRef.current.clear();
      activeGeoLayerRef.current = null;
    };
  }, [placesByState, initialSelectedState, highlightStateOnMap, selectState]);

  // Switch map tile provider cleanly when user changes mapStyle
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const provider = TILE_PROVIDERS[mapStyle] || TILE_PROVIDERS.street;
    tileLayerRef.current = L.tileLayer(provider.url, {
      attribution: provider.attribution,
      maxZoom: provider.maxZoom,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [mapStyle]);

  // Render clustered or individual paranormal markers based on zoom & filters
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersGroup = markersGroupRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();
    markerByIdRef.current.clear();

    const effectiveZoom = selectedState ? Math.max(currentZoom, 7.2) : currentZoom;
    const clustered = clusterLocations(mapFilteredLocations, effectiveZoom);

    clustered.forEach((entry) => {
      if (entry.type === 'cluster') {
        const clusterIcon = L.divIcon({
          className: 'india-cluster-wrap',
          html: `<div class="india-cluster-badge ${entry.hasTop10 ? 'has-top10' : ''}">${entry.items.length}</div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        });
        const clusterMarker = L.marker(entry.latLng, { icon: clusterIcon, zIndexOffset: 240 }).addTo(
          markersGroup
        );
        clusterMarker.on('click', () => {
          map.flyTo(entry.latLng, Math.min(8, map.getZoom() + 2.2), { duration: 0.6 });
        });
        return;
      }

      const loc = entry.loc;
      const isSelectedState = selectedState === loc.state;
      const icon = L.divIcon({
        className: `india-marker-wrap ${loc.isTop10 ? 'is-top10' : ''} ${isSelectedState ? 'is-active-state' : ''}`,
        html: `<span class="india-marker-pulse"></span><span class="india-marker-core"></span>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });

      const marker = L.marker(loc.coordinates, {
        icon,
        title: `${loc.name} (${loc.state})`,
        riseOnHover: true,
        zIndexOffset: loc.isTop10 ? 220 : 180,
      }).addTo(markersGroup);

      markerByIdRef.current.set(loc.id, marker);

      const popupEl = document.createElement('div');
      popupEl.className = 'india-leaflet-popup';
      popupEl.innerHTML = `
        <div class="popup-thumb-wrap">
          <img src="${loc.image}" alt="${loc.name}" loading="lazy" />
          <span class="popup-badge">${loc.isTop10 ? `TOP 10 · RANK ${String(loc.rank).padStart(2, '0')}` : loc.category}</span>
        </div>
        <div class="popup-body">
          <strong>${loc.name}</strong>
          <span class="popup-loc">${loc.location}</span>
          <p class="popup-story">${(loc.folklore || loc.description || '').slice(0, 125)}...</p>
          <div class="popup-footer">
            <span class="popup-coords">${loc.coordinates[0].toFixed(2)}° N, ${loc.coordinates[1].toFixed(2)}° E</span>
            <button type="button" class="popup-btn">Explore &rarr;</button>
          </div>
        </div>
      `;

      const exploreBtn = popupEl.querySelector('.popup-btn');
      if (exploreBtn) {
        exploreBtn.addEventListener('click', () => navigate(`/destinations/${loc.id}`));
      }

      marker.bindPopup(popupEl, { minWidth: 260, maxWidth: 300 });
      marker.on('click', () => {
        setSelectedState(loc.state);
      });
    });
  }, [mapFilteredLocations, currentZoom, selectedState, navigate]);

  // Invalidate map size when side panel opens/closes
  useEffect(() => {
    const t = setTimeout(() => mapInstanceRef.current?.invalidateSize(), 180);
    return () => clearTimeout(t);
  }, [selectedState]);

  useEffect(() => {
    if (selectedState) {
      highlightStateOnMap(selectedState);
    }
  }, [selectedState, highlightStateOnMap]);

  return (
    <div className={`india-proper-explorer ${isFullScreen ? 'is-fullscreen' : ''}`}>
      {/* Top Filter and Search Bar */}
      <div className="explorer-topbar">
        <div className="topbar-search">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search haunted place, city, district, or state..."
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search Indian haunted places and states"
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search">
              <X size={14} />
            </button>
          )}

          {searchFocused && searchResults.length > 0 && (
            <div className="map-search-dropdown" role="listbox" aria-label="Map search suggestions">
              {searchResults.map((res) =>
                res.kind === 'state' ? (
                  <button
                    key={`st-${res.item.id}`}
                    type="button"
                    className="map-search-item"
                    onMouseDown={() => {
                      selectState(res.item.name);
                      setSearchQuery(res.item.name);
                      setSearchFocused(false);
                    }}
                  >
                    <div>
                      <strong>{res.item.name}</strong>
                      <small>{res.item.region} · {(placesByState.get(res.item.name) || []).length} locations</small>
                    </div>
                    <span className="map-search-type">STATE / UT</span>
                  </button>
                ) : (
                  <button
                    key={`loc-${res.item.id}`}
                    type="button"
                    className="map-search-item"
                    onMouseDown={() => {
                      focusPlaceOnMap(res.item);
                      setSearchQuery(res.item.name);
                      setSearchFocused(false);
                    }}
                  >
                    <div>
                      <strong>{res.item.name}</strong>
                      <small>{res.item.location}</small>
                    </div>
                    <span className="map-search-type">
                      {res.item.isTop10 ? `TOP 10 #${res.item.rank}` : res.item.category}
                    </span>
                  </button>
                )
              )}
            </div>
          )}
        </div>

        <div className="topbar-type-filters" role="group" aria-label="Filter marker type">
          <button
            type="button"
            className={`type-filter-pill ${typeFilter === 'all' ? 'is-active' : ''}`}
            onClick={() => setTypeFilter('all')}
          >
            All ({allCombinedLocations.length})
          </button>
          <button
            type="button"
            className={`type-filter-pill ${typeFilter === 'featured' ? 'is-active' : ''}`}
            onClick={() => setTypeFilter('featured')}
          >
            Featured Top 10
          </button>
          <button
            type="button"
            className={`type-filter-pill ${typeFilter === 'documented' ? 'is-active' : ''}`}
            onClick={() => setTypeFilter('documented')}
          >
            Documented Sites
          </button>
        </div>

        <div className="topbar-regions" role="tablist" aria-label="Filter by Indian region">
          {REGIONS.map((region) => (
            <button
              key={region}
              type="button"
              className={`region-pill ${regionFilter === region ? 'active' : ''}`}
              onClick={() => {
                setRegionFilter(region);
                setSelectedState(null);
              }}
            >
              {region}
            </button>
          ))}
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="button-reset-view"
            onClick={resetAllIndiaView}
            title="Reset to All India view"
          >
            <RotateCcw size={13} /> Reset India View
          </button>
        </div>
      </div>

      {/* Main Map Stage + State Top 10 Side Panel / Bottom Sheet */}
      <div className="proper-map-stage">
        <div className={`map-viewport-grid ${selectedState ? 'has-panel' : ''}`}>
          <div className="proper-map-canvas-wrap">
            <div
              ref={mapElementRef}
              className={`proper-leaflet-map map-style-${mapStyle}`}
              role="application"
              aria-label="Interactive Geographic Map of India"
            />

            {/* Map Style Switcher */}
            <div className="map-style-switcher" role="group" aria-label="Map tile style">
              <Layers size={13} style={{ alignSelf: 'center', margin: '0 4px', color: '#91a58c' }} />
              {Object.entries(TILE_PROVIDERS).map(([key, cfg]) => (
                <button
                  key={key}
                  type="button"
                  className={`map-style-btn ${mapStyle === key ? 'is-active' : ''}`}
                  onClick={() => setMapStyle(key)}
                >
                  {cfg.label}
                </button>
              ))}
            </div>

            {/* Floating Map Status Overlay */}
            <div className="map-floating-status">
              <span className="live-radar-dot" />
              <span>
                {selectedState ? (
                  <>
                    <b>{selectedState.toUpperCase()}</b> · {displayPlaces.length} PARANORMAL{' '}
                    {displayPlaces.length === 1 ? 'LOCATION' : 'LOCATIONS'}
                  </>
                ) : (
                  <>
                    <b>INDIA HAUNTED ATLAS</b> · {mapFilteredLocations.length} LOCATIONS · CLICK ANY STATE
                  </>
                )}
              </span>
            </div>

            {/* Map Legend */}
            <div className="map-proper-legend">
              <div className="legend-row">
                <span className="legend-pin top10" /> Featured Top 10 Location
              </div>
              <div className="legend-row">
                <span className="legend-pin standard" /> Documented Folklore Site
              </div>
              <div className="legend-row">
                <span className="legend-pill-sample">State</span> Clickable State / UT
              </div>
            </div>
          </div>

          {selectedState && (
            <StateDetailsPanel
              stateName={selectedState}
              stateMeta={selectedStateMeta}
              places={displayPlaces}
              onClose={resetAllIndiaView}
              onFocusPlace={focusPlaceOnMap}
            />
          )}
        </div>

        {/* Quick State Pills Strip (All 28 States + 8 UTs) */}
        <div className="state-pills-shelf">
          <div className="shelf-header">
            <span className="shelf-title">
              <Compass size={12} /> ALL STATES &amp; UNION TERRITORIES ({filteredStates.length} / 36):
            </span>
            {selectedState ? (
              <span className="active-state-tag">
                SELECTED: <b>{selectedState}</b> ({displayPlaces.length} places)
              </span>
            ) : (
              <span className="active-state-tag">Click any state or UT to open its Top 10 panel</span>
            )}
          </div>
          <div className="state-pills-list">
            {filteredStates.map((state) => {
              const isCurrent = selectedState === state.name;
              const count = (placesByState.get(state.name) || []).length;
              return (
                <button
                  key={state.id}
                  type="button"
                  className={`state-quick-pill ${isCurrent ? 'active' : ''}`}
                  onClick={() => selectState(state.name)}
                >
                  <span>{state.name}</span>
                  <b className="pill-count">{count}</b>
                </button>
              );
            })}
          </div>
        </div>

        {/* State Paranormal Places Dossier */}
        <div className="state-dossier" ref={dossierRef}>
          <div className="dossier-header">
            <div className="dossier-title-wrap">
              <span className="eyebrow">
                <Sparkles size={13} />{' '}
                {selectedState ? selectedStateMeta?.region || 'India' : 'ALL INDIA'} · PARANORMAL FIELD GUIDE
              </span>
              <h2>{selectedState || 'Explore All Paranormal Places in India'}</h2>
              <span className="dossier-count-badge">
                <b>{displayPlaces.length}</b>{' '}
                {displayPlaces.length === 1 ? 'PARANORMAL SITE' : 'PARANORMAL SITES'} FOUND
              </span>
            </div>

            <div className="dossier-actions">
              {selectedState && (
                <button
                  type="button"
                  className="button-ghost"
                  onClick={resetAllIndiaView}
                  title="View summary for all India"
                >
                  View All India ({allCombinedLocations.length})
                </button>
              )}
            </div>
          </div>

          {displayPlaces.length > 0 ? (
            <>
              <div className="dossier-places-grid">
                {(selectedState ? displayPlaces : displayPlaces.slice(0, visibleCount)).map(
                  (place) => {
                    const enriched = getEnrichedLocationDetails(place);
                    return (
                      <article key={place.id} className="dossier-place-card">
                        <div className="card-thumb-wrap">
                          <img
                            src={place.image}
                            alt={place.imageAlt || place.name}
                            loading="lazy"
                            decoding="async"
                          />
                          <span className={`card-badge ${place.isTop10 ? 'is-top10' : ''}`}>
                            {place.isTop10
                              ? `TOP 10 · RANK ${String(place.rank).padStart(2, '0')}`
                              : place.category}
                          </span>
                          <span className="card-coords">
                            <MapPin size={11} /> {place.coordinates[0].toFixed(2)}°,{' '}
                            {place.coordinates[1].toFixed(2)}°
                          </span>
                        </div>

                        <div className="card-body">
                          <div className="card-header-meta">
                            <span className="card-location-text">{place.location} · {place.state}</span>
                          </div>

                          <h3>{place.name}</h3>

                          <p className="card-folklore-excerpt" style={{ marginBottom: 8 }}>
                            <strong style={{ color: '#91a58c', fontWeight: 500 }}>Known for: </strong>
                            {enriched?.whatPeopleKnow}
                          </p>

                          <p className="card-folklore-excerpt">
                            <strong style={{ color: '#d8d5ce', fontWeight: 500 }}>Folklore: </strong>
                            {place.folklore || place.description}
                          </p>

                          <div className="card-actions">
                            <Link to={`/destinations/${place.id}`} className="card-details-btn">
                              <span>Read Full Field Notes</span>
                              <ArrowRight size={14} />
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  }
                )}
              </div>

              {!selectedState && displayPlaces.length > visibleCount && (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '28px' }}>
                  <button
                    type="button"
                    className="button-ghost"
                    onClick={() => setVisibleCount((prev) => prev + 12)}
                    style={{
                      padding: '12px 28px',
                      fontSize: '10px',
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      background: 'var(--dark-charcoal)',
                      borderColor: 'rgba(139, 92, 246, 0.35)',
                      color: 'var(--ghost-white)',
                    }}
                  >
                    View More Places ({displayPlaces.length - visibleCount} more available)
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="dossier-empty">
              <Compass size={34} />
              <h3>No locations found</h3>
              <p>Try clearing your search or selecting a different region.</p>
            </div>
          )}

          <div className="dossier-disclaimer">
            <ShieldCheck size={16} />
            <span>
              <b>Note on Folklore:</b> Reported stories represent cultural lore, oral history, and
              unexplained mysteries. Always follow local travel guidelines and respect historic
              monuments and local communities.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default IndiaStateMapExplorer;
