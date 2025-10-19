import { useEffect, useState, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Job } from '../lib/supabase';
import { formatDistance, calculateDistance } from '../lib/location';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icons in React-Leaflet
if (typeof window !== 'undefined') {
  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  });
}

// Custom icons
const regularIcon = new L.Icon({
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const boostedIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjUiIGhlaWdodD0iNDEiIHZpZXdCb3g9IjAgMCAyNSA0MSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTIuNSAwQzUuNiAwIDAgNS42IDAgMTIuNWMwIDcuOSAxMi41IDI4LjUgMTIuNSAyOC41czEyLjUtMjAuNiAxMi41LTI4LjVDMjUgNS42IDE5LjQgMCAxMi41IDB6IiBmaWxsPSIjRkZENzAwIi8+PGNpcmNsZSBjeD0iMTIuNSIgY3k9IjEyLjUiIHI9IjciIGZpbGw9IiNGRkYiLz48L3N2Zz4=',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

type JobMapProps = {
  jobs: Job[];
  userLocation: { latitude: number; longitude: number } | null;
  onJobSelect?: (job: Job) => void;
};

export default function JobMap({ jobs, userLocation, onJobSelect }: JobMapProps) {
  const [mapInstance, setMapInstance] = useState<L.Map | null>(null);

  const center: [number, number] = useMemo(() => {
    if (userLocation) {
      return [userLocation.latitude, userLocation.longitude];
    }
    if (jobs.length > 0 && jobs[0].latitude && jobs[0].longitude) {
      return [jobs[0].latitude, jobs[0].longitude];
    }
    return [-33.8688, 151.2093]; // Default: Sydney
  }, [userLocation, jobs]);

  useEffect(() => {
    if (mapInstance && center) {
      mapInstance.setView(center, mapInstance.getZoom());
    }
  }, [center, mapInstance]);

  const jobsWithLocation = useMemo(
    () => jobs.filter(job => job.latitude && job.longitude),
    [jobs]
  );

  if (jobsWithLocation.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-xl">
        <div className="text-center p-8">
          <p className="text-gray-600 font-medium mb-2">No jobs with location data</p>
          <p className="text-sm text-gray-500">Jobs need addresses to appear on the map</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      <MapContainer
        center={center}
        zoom={12}
        style={{ width: '100%', height: '100%', minHeight: '500px', borderRadius: '12px' }}
        scrollWheelZoom={true}
        ref={setMapInstance}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

      {userLocation && (
        <Marker
          position={[userLocation.latitude, userLocation.longitude]}
          icon={new L.Icon({
            iconUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjUiIGhlaWdodD0iNDEiIHZpZXdCb3g9IjAgMCAyNSA0MSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTIuNSAwQzUuNiAwIDAgNS42IDAgMTIuNWMwIDcuOSAxMi41IDI4LjUgMTIuNSAyOC41czEyLjUtMjAuNiAxMi41LTI4LjVDMjUgNS42IDE5LjQgMCAxMi41IDB6IiBmaWxsPSIjMzB4MkZGIi8+PGNpcmNsZSBjeD0iMTIuNSIgY3k9IjEyLjUiIHI9IjciIGZpbGw9IiNGRkYiLz48L3N2Zz4=',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
          })}
        >
          <Popup>
            <div className="text-center">
              <p className="font-bold text-blue-600">You are here</p>
            </div>
          </Popup>
        </Marker>
      )}

      {jobsWithLocation.map((job) => {
        const distance = userLocation
          ? calculateDistance(userLocation.latitude, userLocation.longitude, job.latitude!, job.longitude!)
          : null;

        return (
          <Marker
            key={job.id}
            position={[job.latitude!, job.longitude!]}
            icon={job.is_boosted ? boostedIcon : regularIcon}
            eventHandlers={{
              click: () => onJobSelect?.(job)
            }}
          >
            <Popup>
              <div className="min-w-[200px]">
                {job.is_boosted && (
                  <span className="inline-block bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded-full font-bold mb-2">
                    ⚡ BOOSTED
                  </span>
                )}
                <h3 className="font-bold text-gray-900 mb-1">{job.title}</h3>
                <p className="text-sm text-gray-600 mb-2">{job.company_name}</p>
                <p className="text-sm font-semibold text-blue-600 mb-2">{job.pay_rate}</p>
                {distance && (
                  <p className="text-xs text-gray-500">{formatDistance(distance)}</p>
                )}
                <button
                  onClick={() => onJobSelect?.(job)}
                  className="mt-2 w-full bg-blue-600 text-white text-sm py-2 px-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  View Details
                </button>
              </div>
            </Popup>
          </Marker>
        );
      })}
      </MapContainer>
    </div>
  );
}
