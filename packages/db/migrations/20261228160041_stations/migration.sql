CREATE TYPE "city" AS ENUM('rabat', 'sale', 'temara');--> statement-breakpoint
CREATE TYPE "position_source" AS ENUM('point', 'areaCentre');--> statement-breakpoint
CREATE TYPE "taxi_type" AS ENUM('grand', 'petit', 'unknown');--> statement-breakpoint
CREATE TABLE "stations" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"osm_url" text NOT NULL CONSTRAINT "stations_osm_url_unique" UNIQUE,
	"name" text,
	"name_ar" text,
	"name_fr" text,
	"taxi_type" "taxi_type" NOT NULL,
	"city" "city" NOT NULL,
	"nearby_street" text,
	"position" geometry(point,4326) NOT NULL,
	"position_source" "position_source" NOT NULL,
	"edited_on" date NOT NULL
);
--> statement-breakpoint
CREATE INDEX "stations_position_index" ON "stations" USING gist (("position"::geography));