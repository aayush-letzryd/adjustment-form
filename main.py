import os
import psycopg2
from psycopg2 import pool
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Any
import logging
from datetime import datetime, timedelta
import json

# Configure Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="LetzRyd Partner Adjustment API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────────────────────
# Connection Pool
# ─────────────────────────────────────────────────────────
try:
    postgreSQL_pool = psycopg2.pool.SimpleConnectionPool(
        1, 20,
        user=os.environ.get("DB_USER", "postgres"),
        password=os.environ.get("DB_PASS", r"8S5]U3@L^Xz)\FH}"),
        host=os.environ.get("DB_HOST", "35.200.196.113"),
        port=os.environ.get("DB_PORT", "5432"),
        database=os.environ.get("DB_NAME", "postgres")
    )
    if postgreSQL_pool:
        print("[OK] Connection pool created successfully")
except (Exception, psycopg2.DatabaseError) as error:
    print("[ERROR] Error connecting to PostgreSQL:", error)

# ─────────────────────────────────────────────────────────
# Startup — Tables + Seed Data + Safe Schema Migration
# ─────────────────────────────────────────────────────────
@app.on_event("startup")
def startup_event():
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        
        # ── cities ──────────────────────────────────────
        cur.execute("CREATE TABLE IF NOT EXISTS cities (id SERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL UNIQUE);")
        cur.execute("SELECT COUNT(*) FROM cities;")
        if cur.fetchone()[0] == 0:
            cur.execute("INSERT INTO cities (name) VALUES ('Hyderabad'), ('Bangalore'), ('Mumbai'), ('Chennai'), ('Delhi') ON CONFLICT (name) DO NOTHING;")
            print("[OK] Cities seeded")

        # ── hisaab_master (NEW: Simulator for Validation) ──
        # Drop the old mock table to ensure the new schema applies cleanly
        cur.execute("DROP TABLE IF EXISTS hisaab_master CASCADE;")
        
        cur.execute("""
            CREATE TABLE IF NOT EXISTS hisaab_master (
                id SERIAL PRIMARY KEY,
                hisaab_number VARCHAR(100) UNIQUE NOT NULL,
                line_items JSONB,
                created_at TIMESTAMP DEFAULT NOW()
            );
        """)
        cur.execute("SELECT COUNT(*) FROM hisaab_master;")
        if cur.fetchone()[0] == 0:
            # Seed Dummy Data to test the "Current -1" Rule
            # HSB-001 = Current Week (Valid)
            # HSB-002 = Previous Week (Valid)
            # HSB-003 = 3 Weeks Ago (INVALID - Should trigger error)
            cur.execute("""
                INSERT INTO hisaab_master (hisaab_number, line_items, created_at) VALUES 
                ('HSB-001', '["Base Rent", "Tolls"]', NOW()),
                ('HSB-002', '["Base Rent", "Penalties"]', NOW() - INTERVAL '7 days'),
                ('HSB-003', '["Maintenance / Damages"]', NOW() - INTERVAL '21 days')
                ON CONFLICT DO NOTHING;
            """)
            print("[OK] Dummy Hisaab Master seeded for validation testing")

        # ── partner_adjustment (Original Base Table) ─────
        cur.execute("""
            CREATE TABLE IF NOT EXISTS partner_adjustment (
                id SERIAL PRIMARY KEY,
                partner_name VARCHAR(255),
                partner_code VARCHAR(100),
                driver_id VARCHAR(50),
                partner_number VARCHAR(50),
                vehicle_number VARCHAR(100),
                city_name VARCHAR(100),
                partner_type VARCHAR(50),
                adjustment_type VARCHAR(50),
                adjustment_date VARCHAR(50),
                enter_amount VARCHAR(50),
                remittance_towards TEXT,
                adjustment_related_to TEXT,
                remarks TEXT,
                first_level_approval_by VARCHAR(255),
                finance_team_status VARCHAR(50),
                finance_team_remarks TEXT,
                final_level_approval_by VARCHAR(255),
                status VARCHAR(50),
                photo TEXT,
                created_at TIMESTAMP DEFAULT NOW()
            );
        """)
        
        # ── SAFE MIGRATION: Add New Client Requirements ──
        alter_queries = [
            "ALTER TABLE partner_adjustment ADD COLUMN IF NOT EXISTS adjustment_level VARCHAR(100);",
            "ALTER TABLE partner_adjustment ADD COLUMN IF NOT EXISTS hisaab_number VARCHAR(100);",
            "ALTER TABLE partner_adjustment ADD COLUMN IF NOT EXISTS hisaab_line_items TEXT;",
            "ALTER TABLE partner_adjustment ADD COLUMN IF NOT EXISTS severity_level VARCHAR(50);",
            "ALTER TABLE partner_adjustment ADD COLUMN IF NOT EXISTS cost_level VARCHAR(100);",
            "ALTER TABLE partner_adjustment ADD COLUMN IF NOT EXISTS sent_for_approval VARCHAR(20);",
            "ALTER TABLE partner_adjustment ADD COLUMN IF NOT EXISTS sent_to VARCHAR(150);",
            "ALTER TABLE partner_adjustment ADD COLUMN IF NOT EXISTS escalate_to VARCHAR(150);",
            "ALTER TABLE partner_adjustment ADD COLUMN IF NOT EXISTS submitter_comments TEXT;"
        ]
        
        for query in alter_queries:
            cur.execute(query)

        conn.commit()
        cur.close()
        print("[OK] Database setup and schema migration complete")
    except Exception as e:
        print(f"[ERROR] Startup error: {e}")
        conn.rollback()
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Models
# ─────────────────────────────────────────────────────────
class AdjustmentData(BaseModel):
    # Preserved original fields
    partner_name: str
    partner_code: str
    driver_id: Optional[str] = None
    partner_number: Optional[str] = None # Deprecated from UI
    vehicle_number: Optional[str] = None # Deprecated from UI
    city_name: Optional[str] = None      # Deprecated from UI
    partner_type: Optional[str] = None   # Deprecated from UI
    adjustment_type: str
    adjustment_date: str
    enter_amount: str
    remittance_towards: Optional[str] = None
    adjustment_related_to: Optional[str] = None
    remarks: Optional[str] = None
    first_level_approval_by: Optional[str] = None
    finance_team_status: str
    finance_team_remarks: Optional[str] = None
    final_level_approval_by: Optional[str] = None
    status: str
    photo: Optional[Any] = None
    
    # NEW fields integrated
    adjustment_level: Optional[str] = None
    hisaab_number: Optional[str] = None
    hisaab_line_items: Optional[str] = None
    severity_level: Optional[str] = None
    cost_level: Optional[str] = None
    sent_for_approval: Optional[str] = None
    sent_to: Optional[str] = None
    escalate_to: Optional[str] = None
    submitter_comments: Optional[str] = None

def extract_image(val: Any) -> Optional[str]:
    if val is None: return None
    if isinstance(val, list) and len(val) > 0:
        first = val[0]
        return first.get("content") if isinstance(first, dict) else str(first)
    return val if isinstance(val, str) and val.startswith("data:") else None

# ─────────────────────────────────────────────────────────
# Helper: Validate "Current -1" Hisaab Rule
# ─────────────────────────────────────────────────────────
def validate_hisaab_timeline(cur, hisaab_number: str):
    if not hisaab_number:
        return # Skip if empty
    
    cur.execute("SELECT created_at FROM hisaab_master WHERE hisaab_number = %s", (hisaab_number,))
    record = cur.fetchone()
    
    if record:
        hisaab_date = record[0]
        days_old = (datetime.now() - hisaab_date).days
        # If older than 14 days (previous week + current week buffer), reject it.
        if days_old > 14:
            raise HTTPException(
                status_code=400, 
                detail=f"Hisaab {hisaab_number} is too old ({days_old} days). Modifications are only allowed for the current or previous week's Hisaab."
            )

# ─────────────────────────────────────────────────────────
# NEW: Fetch Hisaab Line Items API
# ─────────────────────────────────────────────────────────
@app.get("/api/hisaab/{hisaab_number}")
def get_hisaab_details(hisaab_number: str):
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT hisaab_number, line_items, created_at FROM hisaab_master WHERE hisaab_number = %s;", (hisaab_number,))
        r = cur.fetchone()
        if not r: raise HTTPException(status_code=404, detail="Hisaab not found")
        
        return {
            "hisaab_number": r[0],
            "line_items": r[1],
            "created_at": r[2]
        }
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Cities API
# ─────────────────────────────────────────────────────────
@app.get("/api/cities")
def get_all_cities():
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT id, name FROM cities ORDER BY id;")
        return [{"value": r[1], "text": r[1]} for r in cur.fetchall()]
    except Exception as e:
        logger.error(f"Error: {e}")
        return [] 
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Adjustment API: List
# ─────────────────────────────────────────────────────────
@app.get("/api/adjustment")
def get_all_adjustments():
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM partner_adjustment ORDER BY id DESC;")
        cols = [d[0] for d in cur.description]
        result = [dict(zip(cols, row)) for row in cur.fetchall()]
        return result
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Adjustment API: Single
# ─────────────────────────────────────────────────────────
@app.get("/api/adjustment/{id}")
def get_adjustment(id: int):
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM partner_adjustment WHERE id = %s;", (id,))
        r = cur.fetchone()
        if not r: raise HTTPException(status_code=404, detail="Record not found")
        cols = [d[0] for d in cur.description]
        return dict(zip(cols, r))
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Adjustment API: Create
# ─────────────────────────────────────────────────────────
@app.post("/api/adjustment")
def create_adjustment(data: AdjustmentData):
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        
        # Validate the Current -1 Rule before saving
        validate_hisaab_timeline(cur, data.hisaab_number)

        cur.execute("""
            INSERT INTO partner_adjustment (
                partner_name, partner_code, driver_id, partner_number, vehicle_number, city_name, 
                partner_type, adjustment_type, adjustment_date, enter_amount, 
                remittance_towards, adjustment_related_to, remarks, first_level_approval_by, 
                finance_team_status, finance_team_remarks, final_level_approval_by, status, photo,
                adjustment_level, hisaab_number, hisaab_line_items, severity_level, cost_level, 
                sent_for_approval, sent_to, escalate_to, submitter_comments
            ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            RETURNING id;
        """, (
            data.partner_name, data.partner_code, data.driver_id, data.partner_number, data.vehicle_number, data.city_name,
            data.partner_type, data.adjustment_type, data.adjustment_date, data.enter_amount,
            data.remittance_towards, data.adjustment_related_to, data.remarks, data.first_level_approval_by,
            data.finance_team_status, data.finance_team_remarks, data.final_level_approval_by, data.status,
            extract_image(data.photo),
            
            data.adjustment_level, data.hisaab_number, data.hisaab_line_items, data.severity_level, data.cost_level,
            data.sent_for_approval, data.sent_to, data.escalate_to, data.submitter_comments
        ))
        new_id = cur.fetchone()[0]
        conn.commit()
        return {"success": True, "id": new_id}
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Adjustment API: Update (PUT)
# ─────────────────────────────────────────────────────────
@app.put("/api/adjustment/{id}")
def update_adjustment(id: int, data: AdjustmentData):
    conn = postgreSQL_pool.getconn()
    try:
        cur = conn.cursor()
        
        # Check if record exists
        cur.execute("SELECT id FROM partner_adjustment WHERE id = %s;", (id,))
        if not cur.fetchone():
            raise HTTPException(status_code=404, detail="Record not found")

        # Validate the Current -1 Rule before saving edits
        validate_hisaab_timeline(cur, data.hisaab_number)

        # Update Query
        cur.execute("""
            UPDATE partner_adjustment SET
                partner_name=%s, partner_code=%s, driver_id=%s, partner_number=%s, vehicle_number=%s, city_name=%s,
                partner_type=%s, adjustment_type=%s, adjustment_date=%s, enter_amount=%s, remittance_towards=%s,
                adjustment_related_to=%s, remarks=%s, first_level_approval_by=%s, finance_team_status=%s,
                finance_team_remarks=%s, final_level_approval_by=%s, status=%s, photo=%s,
                adjustment_level=%s, hisaab_number=%s, hisaab_line_items=%s, severity_level=%s, cost_level=%s,
                sent_for_approval=%s, sent_to=%s, escalate_to=%s, submitter_comments=%s
            WHERE id = %s;
        """, (
            data.partner_name, data.partner_code, data.driver_id, data.partner_number, data.vehicle_number, data.city_name,
            data.partner_type, data.adjustment_type, data.adjustment_date, data.enter_amount, data.remittance_towards,
            data.adjustment_related_to, data.remarks, data.first_level_approval_by, data.finance_team_status,
            data.finance_team_remarks, data.final_level_approval_by, data.status, extract_image(data.photo),
            data.adjustment_level, data.hisaab_number, data.hisaab_line_items, data.severity_level, data.cost_level,
            data.sent_for_approval, data.sent_to, data.escalate_to, data.submitter_comments,
            id
        ))
        
        conn.commit()
        return {"success": True, "id": id}
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        postgreSQL_pool.putconn(conn)

# ─────────────────────────────────────────────────────────
# Static files
# ─────────────────────────────────────────────────────────
app.mount("/", StaticFiles(directory=".", html=True), name="static")