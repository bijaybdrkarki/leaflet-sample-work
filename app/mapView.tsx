"use client"

import { useEffect } from "react";
import L from "leaflet";
import {
    Marker,
    MapContainer,
    Polyline,
    ScaleControl,
    TileLayer,
    Tooltip,
    useMap
} from "react-leaflet";
import markerIcon from "leaflet/dist/images/marker-icon.png"
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png"
import markerShadow from "leaflet/dist/images/marker-shadow.png"
import "leaflet/dist/leaflet.css";

type Position = [number, number]

type props = {
    start: Position;
    end: Position;
    radius: number; //meters
}

function imageURL (image: string | {src: string}): string {
 return typeof image === 'string' ? image : image.src
}

const MarkerOptions = L.icon({
    iconUrl: imageURL(markerIcon),
    iconRetinaUrl: imageURL(markerIcon2x),
    shadowUrl: imageURL(markerShadow),
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    tooltipAnchor : [16, -28],
    shadowSize: [41, 41]
})

function FitBounds({start, end, radius}: props) {
    const map = useMap()
    
    useEffect(() => {
        map.invalidateSize();
        const circle = L.circle(start, {radius}).addTo(map)
        const bounds = circle.getBounds();
        bounds.extend(end);
        map.fitBounds(bounds, {padding: [20,20], maxZoom: 14});

        return () => {circle.remove()};
    }, [map, start, end, radius]);

    return null;
}

export default function MapView({start, end, radius}: props){
    return (
        <MapContainer
          center= {start}
          zoom={10}
          scrollWheelZoom
          style={{height:500, width: "100%"}}
        >
            <TileLayer 
              attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              
            />
            <ScaleControl />
            <FitBounds start={start} end={end} radius={radius}/>

            <Polyline positions ={[start, end]} pathOptions={{color: "red"}}>
                <Tooltip>{radius.toFixed(2)} m</Tooltip>
            </Polyline>

            <Marker position={start} icon={MarkerOptions}>
                <Tooltip>Start: {start[0]}, {start[1]}</Tooltip>
            </Marker>

            <Marker position={end} icon={MarkerOptions}>
                <Tooltip>end: {end[0]}, {end[1]}</Tooltip>
            </Marker>
            

        </MapContainer>
    )
}