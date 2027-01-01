import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { getCategoryConfig } from '../../constants/categories';
import { extractLatLng, resolvePlaceName } from '../../constants/map';

// Pin görünümlü divIcon (kategori rengiyle)
const pinIcon = (rawCategory) => {
  const config = getCategoryConfig(rawCategory);
  return L.divIcon({
    className: 'bg-transparent border-0',
    html: `
      <div style="
        background-color: ${config.color};
        width: 22px; height: 22px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 2px solid white;
        box-shadow: 2px 2px 6px rgba(0,0,0,0.35);
      "></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 22],
    popupAnchor: [0, -22],
  });
};

const clusterIcon = (cluster) => {
  const count = cluster.getChildCount();
  const size = count >= 100 ? 46 : count >= 25 ? 40 : 34;
  return L.divIcon({
    className: 'bg-transparent border-0',
    html: `
      <div style="
        width:${size}px;height:${size}px;border-radius:9999px;
        background:rgba(160,82,45,0.88);color:#fff;
        display:flex;align-items:center;justify-content:center;
        font-family:system-ui,sans-serif;font-weight:600;font-size:13px;
        border:3px solid rgba(255,255,255,0.9);
        box-shadow:0 2px 8px rgba(0,0,0,0.3);
      ">${count}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);

/**
 * Mekan işaretlerini kümeleyerek (clustering) çizer.
 * Türkiye geneline ölçeklenirken on binlerce işaret tek tek çizilemez;
 * leaflet.markercluster yakınlaştıkça kümeleri açar.
 *
 * Props:
 *   places      — mekan listesi
 *   onSelect    — popup butonuna tıklanınca (place) ile çağrılır
 *   actionLabel — popup buton yazısı (varsayılan: "Detayları gör →")
 */
const ClusteredPlaceMarkers = ({ places, onSelect, actionLabel = 'Detayları gör →' }) => {
  const map = useMap();

  // onSelect her render'da yeniden oluşabilir; ref sayesinde yalnızca mekan
  // listesi değişince işaretler yeniden çizilir.
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const markers = [];
    const group = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 48,
      spiderfyOnMaxZoom: true,
      iconCreateFunction: clusterIcon,
    });

    (places || []).forEach((place) => {
      const latlng = extractLatLng(place);
      if (!latlng || !place) return;

      const rawCategory =
        Array.isArray(place.kategori) && place.kategori.length > 0
          ? place.kategori[0]
          : place.kategori || place.category;

      const name = escapeHtml(resolvePlaceName(place));
      const marker = L.marker(latlng, { icon: pinIcon(rawCategory) });

      const popupEl = document.createElement('div');
      popupEl.innerHTML = `
        <div style="font-family:system-ui,sans-serif;min-width:150px">
          <strong style="color:#A0522D">${name}</strong><br/>
          <button type="button"
            style="margin-top:6px;background:none;border:none;padding:0;
                   color:#D4883A;font-weight:600;font-size:12px;
                   text-decoration:underline;cursor:pointer">
            ${escapeHtml(actionLabel)}
          </button>
        </div>`;
      popupEl.querySelector('button')?.addEventListener('click', () => {
        onSelectRef.current?.(place);
        marker.closePopup();
      });
      marker.bindPopup(popupEl);
      markers.push(marker);
    });

    group.addLayers(markers);
    map.addLayer(group);
    return () => {
      map.removeLayer(group);
    };
  }, [map, places, actionLabel]);

  return null;
};

export default ClusteredPlaceMarkers;
