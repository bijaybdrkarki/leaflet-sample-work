"use client"

import MapDialog from "./MapDialog";
import {useState} from "react"
import dynamic from "next/dynamic";
// import SampleGeoJson from "./SampleGeoJson"
const SampleGeoJson = dynamic(() => import("./SampleGeoJson"), {
  ssr: false,
  loading: () => <p>Loading map...</p>,
});

type Location = {lat: string; lon: string};
type AngleUnit = "deg"| "rad";
type DistanceUnit = "km" | "m";
type MapData = {
  start : [number, number];
  end: [number, number];
  radius: number;
}

const EARTH_RADIUS_KM = 6371;
const toRadians = (degrees: number) => (degrees * Math.PI)/ 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

function parseNumber(value: string): number | null {
  if (value.trim()=== "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function parseLocation(location: Location){
  const lat = parseNumber(location.lat);
  const lon = parseNumber(location.lon);

  if (
    lat === null ||
    lon === null ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return null;
  }

  return {lat, lon};
}

function betweenLocations(start: Location, end: Location) {
  const a = parseLocation(start);
  const b = parseLocation(end);

  if (!a || !b) return null;

  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const deltaLat = lat2-lat1;
  const deltaLon = toRadians(b.lon - a.lon);

  const haversine = 
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon/2) ** 2;

  const distance = 2* EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1, haversine)));
   
  const y = Math.sin(deltaLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);

  // the intial bearing is undefined for identical or antipodal points
  const azimuth = Math.hypot(x,y) < 1e-12 ? null : (toDegrees(Math.atan2(y,x)) +360) % 360;

  return {distance, azimuth}
}

function destination(start: Location, azimuth: string, distance: string, angleUnit: AngleUnit, DistanceUnit: DistanceUnit){
  
  
  const location = parseLocation(start);
  const angle = parseNumber(azimuth);
  const length = parseNumber(distance);

  if (!location || angle === null || length === null || length < 0){
    return null;
  }

  const bearing = angleUnit === "deg" ? toRadians(angle) : angle;
  const distanceKm = DistanceUnit === 'm' ? length /1000 : length;
  const angularDistance = distanceKm / EARTH_RADIUS_KM;
  const lat1 = toRadians(location.lat)
  const lon1 = toRadians(location.lon);


  const sinLat = Math.sin(lat1) * Math.cos(angularDistance) + Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearing);

  const lat2 = Math.asin(Math.max(-1, Math.min(1, sinLat)));
  const lon2 = lon1 + 
                Math.atan2(
                  Math.sin(bearing)* Math.sin(angularDistance)* Math.cos(lat1), 
                  Math.cos(angularDistance) - Math.sin(lat1)* Math.sin(lat2))
  
  const longitude = ((toDegrees(lon2) + 540) % 360 + 360) % 360 - 180;

  return {lat: toDegrees(lat2), lon: longitude};

}

export default function Page(){
  const [view , setView] = useState<"azimuth" | "geojson">("azimuth")

  return(
    <main>
      <nav aria-label="Select tool" style={{margin : '2em'}}>
        <button type="button" aria-pressed={view === "azimuth"} onClick={() => setView("azimuth")}>Azimuth-distance</button>
        {"  "}
        <button type="button" aria-pressed={view === "geojson"} onClick={() => setView("geojson")}>Sample-geojson</button>
      </nav>
      <div hidden={view !== 'azimuth'}><AzimuthCalculator /></div>
      {view === 'geojson' && <SampleGeoJson />}
    </main>
  )
}

function AzimuthCalculator(){
  const [start, setStart] = useState<Location>({
    lat: "49.279875036130214",
    lon: "-123.12465665247002",
  });

  const [end, setEnd] = useState<Location>({
    lat: "49.28547400891856",
    lon: "-123.12562224776546",
  })

  const [outputAngleUnit, setOutputAngleUnit] = useState<AngleUnit> ("deg")
  const [outputDistanceUnit, setOutputDistanceUnit] = useState<DistanceUnit>("km");

  const [origin, setOrigin] = useState<Location>({
    lat: "42.1294758",
    lon: "-82.7453536"
  })

  const [azimuth, setAzimuth] = useState("90");
  const [distance, setDistance]= useState("1");
  const [AngleUnit, setAngleUnit] = useState<AngleUnit>("deg")
  const [DistanceUnit, setDistanceUnit] = useState<DistanceUnit>("km");
  const [MapData, setMapData] = useState<MapData | null> (null)
  
  const result = betweenLocations(start, end);
  const target = destination(origin, azimuth, distance, AngleUnit, DistanceUnit);

  function changeAngleUnit(next: AngleUnit){
      const value = parseNumber(azimuth)
      if (value !== null && next !== AngleUnit){
        setAzimuth(String(Number((next === 'rad'? toRadians(value) : toDegrees(value)).toFixed(10))))
      }
      setAngleUnit(next);
  }

  function changeDistanceUnit(next: DistanceUnit) {
    const value = parseNumber(distance);
    if (value !== null && next !== DistanceUnit){
      setDistance(String(Number((next === 'm' ? value * 1000 : value / 1000).toFixed(10))))
    } 
    setDistanceUnit(next);
  }

  return (
    <main style ={{maxWidth : 850, margin: "40px auto", padding: "0 20px", fontFamily: "Arial, sans-serif"}}>
      <h1>Azimuth &amp; Distance Calculator</h1>
      <p>Coordiantes are in decimal degrees. Azimuth is measured clockwise from north.</p>
      <p>Latitude: -90 to +90. longitude: -180 to 180</p>
      <p>calculations use a spherical Earth with a radius of 6,371 km. </p>


      <section>
        <h2>Coordinates to azimuth and distance</h2>
        <div style={{display: "flex", justifyContent: "space-between"}}>
          <table>
          <thead>
            <tr>
              <th>Location</th>
              <th>Latitude</th>
              <th>Longitude</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Start</th>
              <td>
                <input arai-label="Start latitude" inputMode="decimal" value ={start.lat}
                onChange={(e) => setStart({...start, lat: e.target.value})} />
              </td>
              <td>
                <input arai-label="Start longitude" inputMode="decimal" value ={start.lon}
                onChange={(e) => setStart({...start, lon: e.target.value})} />
              </td>
            </tr>
            <tr>
              <th scope="row">End</th>
              <td>
                <input arai-label="End latitude" inputMode="decimal" value ={end.lat}
                onChange={(e) => setEnd({...end, lat: e.target.value})} />
              </td>
              <td>
                <input arai-label="End longitude" inputMode="decimal" value ={end.lon}
                onChange={(e) => setEnd({...end, lon: e.target.value})} />
              </td>
            </tr>
          </tbody>
          </table>

          <table>
            <thead>
              <tr>
                <th>Result</th>
                <th>Value</th>
                <th>Unit</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Azimuth</th>
                <td>
                  {result?.azimuth == null 
                  ? "-" 
                  : (outputAngleUnit === "deg" 
                    ? result.azimuth
                    : toRadians(result.azimuth)).toFixed(2)}
                </td>
                <td>
                  <select aria-label="output azimuth unit" value={outputAngleUnit}
                  onChange={(e) => setOutputAngleUnit(e.target.value as AngleUnit)}>
                    <option value='deg'>degrees</option>
                    <option value='rad'>radians</option>
                  </select>
                </td>
              </tr>
              <tr>
                <th scope="row">Distance</th>
                <td>
                  {result
                  ? (outputDistanceUnit === "km" 
                    ? result.distance
                    : result.distance * 1000).toFixed(3)
                  : "-"}
                </td>
                <td>
                  <select aria-label="output distance unit" value={outputDistanceUnit}
                  onChange={(e) => setOutputDistanceUnit(e.target.value as DistanceUnit)}>
                    <option value='km'>km</option>
                    <option value='m'>m</option>
                  </select>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        

        <button
          type ="button"
          disabled = {!result}
          onClick={() => {
            const from = parseLocation(start)
            const to = parseLocation(end)

            if (from && to && result){
              setMapData({
                start : [from.lat, from.lon],
                end: [to.lat, to.lon],
                radius: result.distance * 1000,
              });
            }
          }}
        >
          See in map
        </button>

        {!result && <p role="alert">Enter valid coordiantes for both locations.</p>}
        {result && result.azimuth === null && (
          <p>Azimuth is undefined for identical or antipodal locations.</p>
        )}
      </section>

      <br />

      <hr />

      <br />
      <section>
        <h2>Azimuth and distance to cordinates</h2>
        <div style={{display: "flex", justifyContent: "space-between"}}>
        <table>
          <tbody>
            <tr>
              <th scope="row"><label htmlFor="origin-lat">start latitude</label></th>
              <td><input id="origin-lat" inputMode="decimal" value={origin.lat} 
              onChange={(e) => setOrigin({...origin, lat: e.target.value})} /></td>
            </tr>
            <tr>
              <th scope="row"><label htmlFor="origin-lon">start longitude</label></th>
              <td><input id="origin-lon" inputMode="decimal" value={origin.lon} 
              onChange={(e) => setOrigin({...origin, lon: e.target.value})} /></td>
            </tr>
            <tr>
              <th scope="row"><label htmlFor="azimuth">Azimuth</label></th>
              <td><input id="azimuth" inputMode="decimal" value={azimuth} 
              onChange={(e) => setAzimuth(e.target.value)} /></td>
              <td>
                <select aria-label="Input azimuth unit" value={AngleUnit}
                onChange={(e) => changeAngleUnit(e.target.value as AngleUnit)}>
                  <option value='deg'>degrees</option>
                  <option value='rad'>radians</option>
                </select>
              </td>
            </tr>
            <tr>
              <th scope="row"><label htmlFor="distance">Distance</label></th>
              <td><input id="distance" inputMode="decimal" value={distance} 
              onChange={(e) => setDistance(e.target.value)} /></td>
              <td>
                <select aria-label="Input distance unit" value={DistanceUnit}
                onChange={(e) => changeDistanceUnit(e.target.value as DistanceUnit)}>
                 <option value='km'>km</option>
                  <option value='m'>m</option>
                </select>
              </td>
            </tr>
          </tbody>
        </table>

         {target ? (
          <table>
            <tbody>
              <tr><th scope='row'>Destination latitude</th><td>{target.lat.toFixed(10)}</td></tr>
              <tr><th scope='row'>Destination longitude</th><td>{target.lon.toFixed(10)}</td></tr>
            </tbody>
          </table>
        ): (
          <p role="alert">Enter valid coordinates, an azimuth, and a non-negative distance</p>
        )}

        </div>

        <button
          type ="button"
          disabled = {!target}
          onClick={() => {
            const from = parseLocation(origin)
            const length = parseNumber(distance)

            if (from && target && length!== null && length >= 0){
              setMapData({
                start : [from.lat, from.lon],
                end: [target.lat, target.lon],
                radius: DistanceUnit === 'km' ? length * 1000 : length,
              });
            }
          }}
        >
          See in map
        </button>

       
      </section>

      
      {MapData && (
        <MapDialog
          start= {MapData.start}
          end = {MapData.end}
          radius ={MapData.radius}
          onClose= {() => setMapData(null)}
        /> 
      )}

    </main>
  )
}


