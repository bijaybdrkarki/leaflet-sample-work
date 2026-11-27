"use client";

import {useEffect, useMemo, useState} from "react";
import L from "leaflet";
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";
import { GeoJSON, MapContainer, Marker, TileLayer, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

type TierProperties = { AREA_LABEL : string ; AREA_NAME : string};
type TierFeature = Feature<Polygon | MultiPolygon , TierProperties>;
type TierCollection = FeatureCollection<Polygon | MultiPolygon , TierProperties>;
type Tier = "4"| "5";



const northTiers: Record<Tier, Set<string>> = {
    "4" : new Set(["4-170", "4-171", "4-172"]),
    "5" : new Set([
        "5-637","5-638","5-639","5-640","5-641","5-642",
        "5-643","5-644","5-645","5-646","5-647","5-648",
        "5-649","5-650","5-651","5-652","5-653","5-654",
    ])
};

function centroid(feature: TierFeature): L.LatLng {
    const polygons = feature.geometry.type === "Polygon"
    ? [feature.geometry.coordinates]
    : feature.geometry.coordinates

    let lat =  0;
    let lon = 0;
    let count = 0;
    for (const polygon of polygons) {
        for (const ring of polygon){
            for (const point of ring.slice(0,-1)){
                lon += point[0];
                lat += point[1];
                count ++
            }
        }
    }
    return L.latLng(lat/count, lon/count);
}


function labelIcon(label: string): L.DivIcon {
    const content = document.createElement("span");
    content.textContent = label;
    return L.divIcon({className: "tier-label", html : content,  iconSize: [0,0]});
}

function TierLabels({features}: {features: TierFeature[]}) {
    const map = useMapEvents({
        zoomend : () => setViewport({zoom: map.getZoom(), bounds: map.getBounds()}),
        moveend : () => setViewport({zoom: map.getZoom(), bounds: map.getBounds()}),
    })

    const [viewport, setViewport] = useState(() => ({
        zoom : map.getZoom(),
        bounds : map.getBounds(),
    }));

    const labels = useMemo(() => features.map((feature) => ({
        label: feature.properties.AREA_LABEL,
        position: centroid(feature),
    })), [features] );

    if (viewport.zoom < 6) return null;
    return (
        <>
         {labels.filter(({position}) => viewport.bounds.contains(position)).map(({label, position}) => (
            <Marker 
                key={label}
                position={position}
                interactive={false}
                keyboard={false}
                icon = {labelIcon(label)}
            />
         ))}
        </>
    );
}

export default function SampleGeoJson(){
    const [data, setData] = useState<TierCollection | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [tier, setTier] = useState<Tier>('4')
    const [excludeNorth, setExcludeNorth] = useState(true);
    const [selected, setSelected] = useState< string | null>(null);


    useEffect(() => {
        const controller =new AbortController();
        // this can be loaded by using next api load, this is only sample so did this
        async function load(){
            try {
                const response = await fetch("./polygon.json.gz", {signal: controller.signal});
                if (! response.ok) throw new Error (`Dataset request failed (${response.status})`);
                if (! response.body) throw new Error ("Dataset response has no body");
                if (typeof DecompressionStream === "undefined"){
                    throw new Error("this browser does not support gzip decompression")
                }

                const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
                const parsed : unknown = JSON.parse(await new Response(stream).text());
                if (!parsed || typeof parsed !== "object" || !("type" in parsed) ||
                    parsed.type !== "FeatureCollection" || !("features" in parsed) ||
                    !Array.isArray(parsed.features)){
                        throw new Error("The polygon dataset is not Geojson FeatureCollection ")
                }
                    setData(parsed as TierCollection)
            } catch (reason){
                if (!controller.signal.aborted){
                    setError(reason instanceof Error ? reason.message : "Unable to load the polygon Dataset" );
                }
            }
        }
        void load();
        return () => controller.abort();
    }, []);

    const features = useMemo(() => data?.features.filter((feature)=> {
        const label = feature.properties.AREA_LABEL;
        return label.startsWith(`${tier}-`) && label.split("-").length === 2 &&
         (!excludeNorth || !northTiers[tier].has(label));
    }) ?? [], [data, tier, excludeNorth]);

    const collection = useMemo<TierCollection>(() => ({
        type: "FeatureCollection",
        features
    }), [features]);

    return (
        <section>
            <h1>Sample GeoJSON</h1>
            <p>Zoom to level 6 or closer to see tier numbers, Click a tier to see its name</p>
            <label>Tier{" "}
                <select value={tier} onChange={(event)=> {
                    setTier(event.target.value as Tier);
                    setSelected(null);
                }}>
                    <option value="4">Tier 4</option>
                    <option value="5">Tier 5</option>
                </select>
            </label>{" "}
            <label>
                <input type="checkbox" checked={excludeNorth} onChange={(event)=> {
                    setExcludeNorth(event.target.checked);
                    setSelected(null);
                 }} /> Exclude North
            </label>
            
            {error && <p role="alert"> Cloud not load the polygon dataset : {error}</p>}
            {!data && !error && <p>loading polygon dataset...</p>}
            {data && (
                <MapContainer center={[54.7267, -100]} zoom={4} scrollWheelZoom preferCanvas style={{height: 600, width: "80%", marginLeft : '2em'}}>
                    <TileLayer 
                        attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              
                    />
                    <GeoJSON 
                        key={`${tier}-${excludeNorth}`}
                        data={collection}
                        style = {(feature) => ({
                            color : feature?.properties.AREA_LABEL === selected ? "yellow" : "#4b286d",
                            weight : feature?.properties.AREA_LABEL === selected ? 5 : 2,
                            fillColor: "#4b286d",
                            fillOpacity: feature?.properties.AREA_LABEL === selected ? 0.4 : 0.3,
                        })}
                        onEachFeature={(feature, layer) => {
                            const content = document.createElement("span");
                            content.textContent = `${feature.properties.AREA_LABEL} : ${feature.properties.AREA_NAME}`;
                            layer.bindPopup(content);
                            layer.on("click", () => setSelected(feature.properties.AREA_LABEL));
                        }}
                    />
                    <TierLabels features={features} />
                </MapContainer>
            )}
        </section>
    );
}