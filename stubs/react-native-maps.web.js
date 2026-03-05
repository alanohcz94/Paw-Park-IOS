import React from "react";
import { View } from "react-native";

const MapView = (props) => React.createElement(View, props);
MapView.Animated = MapView;

const Marker = (props) => React.createElement(View, props);
const Callout = (props) => React.createElement(View, props);
const Circle = (props) => React.createElement(View, props);
const Polygon = (props) => React.createElement(View, props);
const Polyline = (props) => React.createElement(View, props);

export default MapView;
export { Marker, Callout, Circle, Polygon, Polyline };
