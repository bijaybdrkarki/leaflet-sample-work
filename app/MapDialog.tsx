"use client"

import dynamic from "next/dynamic";
import { useEffect, useRef , useState} from "react";

const MapView = dynamic(() => import("./mapView"),{
    ssr: false,
    loading: () => <p>Loading Map....</p>,
});

type Props = {
    start: [number, number];
    end: [number, number];
    radius: number;
    onClose: () => void;
}

export default function MapDialog({start, end, radius, onClose}: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [mapReady,setMapReady] = useState(false)

    useEffect(()=> {
        if (dialogRef.current && !dialogRef.current.open){
            dialogRef.current.showModal();
        }

        setMapReady(true)
    }, []);

    return(
        <dialog
         ref={dialogRef}
         aria-labelledby="map-title"
         onCancel={onClose}
         style={{width: "min(90vw, 900px)", padding: 20}}>
            <div style={{display: "flex", justifyContent : "space-between"}}>
                <h2 id="map-title">Location map</h2>
                <button type="button" onClick={onClose}>Close</button>
            </div>
            <div style={{marginTop: 16}}>
                <MapView start={start} end={end} radius={radius} />
            </div>
         </dialog>
    );
}