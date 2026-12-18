# Price River watershed, Utah

The shaded polygon is the Price subbasin (HUC 14060007). The dot marks the town of Price. The map gives regional context. It does not locate the farmer’s land.

The Upper Colorado River Commission’s [2023 system conservation report, Table 7, p. 19](https://www.ucrcommission.com/wp-content/uploads/2024/06/2023_SCPP_Report_June2024.pdf#page=19) reports a 150-acre crop-switching project on the Price River. It lists 114 acre-feet as the projected reduction in consumptive use and 85 acre-feet as the end-of-season estimate. The latter equals about 105 million liters. Their team used OpenET eeMETRIC for the enrolled and nearby comparison fields and estimated the contribution of rainfall from surrounding nonirrigated land. This is a single project's estimated savings in 2023.

Original locator made for Satellite Lab from US federal geospatial datasets. The state outline and Price town centroid come from 2023 US Census cartographic boundaries. The watershed uses the USGS and USDA NRCS Watershed Boundary Dataset. River lines and Scofield Reservoir use the USGS National Hydrography Dataset, while the shaded relief comes from the USGS 3D Elevation Program. The scale uses the local latitude.

- [huc8.json](https://hydro.nationalmap.gov/arcgis/rest/services/wbd/MapServer/4/query?where=HUC8%3D%2714060007%27&outFields=*&outSR=4326&f=geojson)
- [census.zip](https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_us_state_500k.zip)
- [pstream6.json](https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/6/query?where=gnis_name%20%3D%20%27Price%20River%27&outFields=gnis_name&geometry=-111.5,38.6,-109.7,40.1&inSR=4326&geometryType=esriGeometryEnvelope&outSR=4326&maxAllowableOffset=0.0005&f=geojson)
- [places.zip](https://www2.census.gov/geo/tiger/GENZ2023/shp/cb_2023_49_place_500k.zip)
- [scofield.json](https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/12/query?where=gnis_name%20%3D%20%27Scofield%20Reservoir%27&outFields=gnis_name&geometry=-111.5,38.6,-109.7,40.1&inSR=4326&geometryType=esriGeometryEnvelope&outSR=4326&maxAllowableOffset=0.0005&f=geojson)
- [g6.json](https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer/6/query?where=gnis_name%20%3D%20%27Green%20River%27&outFields=gnis_name&geometry=-110.37,38.92,-109.4,40.15&inSR=4326&geometryType=esriGeometryEnvelope&outSR=4326&maxAllowableOffset=0.0007&f=geojson)
- [t820.tif](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox=-111.55%2C38.98%2C-109.55%2C40.16&bboxSR=4326&size=820%2C820&imageSR=4326&format=tiff&pixelType=F32&f=image)
