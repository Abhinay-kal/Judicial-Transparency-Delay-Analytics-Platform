from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import text

def find_conflicts_of_interest(db: Session, case_id: int, max_depth: int = 3) -> Dict[str, Any]:
    """
    Uses a recursive CTE to traverse the financial knowledge graph from the
    assigned judge of a case to any litigant or advocate involved in the case.
    """
    # The query finds paths originating from any EntityNode tied to a Judge assigned to hearings of `case_id`
    # and terminating at any EntityNode tied to an Advocate or CaseParty linked to `case_id`.
    sql = text("""
    WITH RECURSIVE 
    
    -- 1. Get the starting nodes: Judges assigned to this case
    starting_nodes AS (
        SELECT DISTINCT fen.id as node_id
        FROM financial_entity_nodes fen
        JOIN judges j ON j.id = fen.linked_judge_id
        JOIN hearings h ON h.judge_id = j.id
        WHERE h.case_id = :case_id
    ),
    
    -- 2. Get the target nodes: Advocates and Parties linked to this case
    target_nodes AS (
        -- Advocates
        SELECT DISTINCT fen.id as node_id, 'ADVOCATE' as role
        FROM financial_entity_nodes fen
        JOIN advocates adv ON adv.id = fen.linked_advocate_id
        JOIN case_counsel cc ON cc.advocate_id = adv.id
        WHERE cc.case_id = :case_id
        
        UNION
        
        -- Litigants (Companies/Individuals) matched by name or via official_id
        SELECT DISTINCT fen.id as node_id, 'LITIGANT' as role
        FROM financial_entity_nodes fen
        JOIN case_party_links cpl ON (cpl.party_name ILIKE '%' || fen.name || '%' OR fen.id = cpl.official_id)
        WHERE cpl.case_id = :case_id
    ),
    
    -- 3. Recursive Graph Traversal (BFS)
    graph_paths (
        source_id, target_id, relationship_type, path_array, edge_array, depth
    ) AS (
        -- Base Case: Edges leaving the starting nodes
        SELECT 
            fer.source_node_id, 
            fer.target_node_id, 
            fer.relationship_type, 
            ARRAY[fer.source_node_id, fer.target_node_id], 
            ARRAY[fer.relationship_type::text],
            1 as depth
        FROM financial_entity_relationships fer
        JOIN starting_nodes sn ON sn.node_id = fer.source_node_id
        
        UNION ALL
        
        -- Recursive Step
        SELECT 
            fer.source_node_id,
            fer.target_node_id,
            fer.relationship_type,
            gp.path_array || fer.target_node_id,
            gp.edge_array || fer.relationship_type::text,
            gp.depth + 1
        FROM financial_entity_relationships fer
        JOIN graph_paths gp ON fer.target_node_id = gp.target_id
        WHERE gp.depth < :max_depth
          AND NOT fer.target_node_id = ANY(gp.path_array) -- Prevent cycles
    )
    
    -- 4. Filter for paths that land on a target node
    SELECT 
        gp.path_array, 
        gp.edge_array, 
        gp.depth,
        tn.role as target_role
    FROM graph_paths gp
    JOIN target_nodes tn ON tn.node_id = gp.target_id
    """)
    
    results = db.execute(sql, {"case_id": case_id, "max_depth": max_depth}).fetchall()
    
    conflicts = []
    for row in results:
        # Reconstruct the path with node names
        path_nodes = row.path_array
        edge_types = row.edge_array
        
        # Fetch node names
        node_names_query = text("SELECT id, name, node_type FROM financial_entity_nodes WHERE id = ANY(:node_ids)")
        nodes = db.execute(node_names_query, {"node_ids": path_nodes}).fetchall()
        node_map = {n.id: {"name": n.name, "type": n.node_type} for n in nodes}
        
        path_description = []
        for i in range(len(path_nodes) - 1):
            n1 = node_map[path_nodes[i]]
            rel = edge_types[i]
            n2 = node_map[path_nodes[i+1]]
            path_description.append(f"({n1['name']} [{n1['type']}]) -[{rel}]-> ({n2['name']} [{n2['type']}])")
            
        conflicts.append({
            "target_role": row.target_role,
            "degrees_of_separation": row.depth,
            "path_chain": path_description,
            "node_ids": path_nodes
        })
        
    return {
        "case_id": case_id,
        "conflicts_found": len(conflicts),
        "conflicts": conflicts
    }


def detect_wealth_anomalies(db: Session, entity_node_id: int) -> Dict[str, Any]:
    """
    Analyzes an entity's AssetDisclosures over time to detect abnormal wealth spikes.
    """
    sql = text("""
        SELECT declaration_year, total_assets_inr, total_liabilities_inr
        FROM financial_asset_disclosures
        WHERE entity_node_id = :node_id
        ORDER BY declaration_year ASC
    """)
    disclosures = db.execute(sql, {"node_id": entity_node_id}).fetchall()
    
    if len(disclosures) < 2:
        return {"anomaly_detected": False, "reason": "Insufficient data (needs >= 2 years)"}
        
    timeline = []
    max_yoy_growth = 0
    anomaly_detected = False
    
    for i in range(1, len(disclosures)):
        prev = disclosures[i-1]
        curr = disclosures[i]
        
        prev_net = prev.total_assets_inr - prev.total_liabilities_inr
        curr_net = curr.total_assets_inr - curr.total_liabilities_inr
        
        # Avoid division by zero
        if prev_net <= 0:
            growth_pct = 100.0 if curr_net > 0 else 0.0
        else:
            growth_pct = ((curr_net - prev_net) / prev_net) * 100.0
            
        if growth_pct > max_yoy_growth:
            max_yoy_growth = growth_pct
            
        # Flag if YoY growth > 300% and nominal growth > 1 Crore (10M INR)
        is_anomaly = growth_pct > 300.0 and (curr_net - prev_net) > 10_000_000
        if is_anomaly:
            anomaly_detected = True
            
        timeline.append({
            "from_year": prev.declaration_year,
            "to_year": curr.declaration_year,
            "growth_percentage": round(growth_pct, 2),
            "absolute_growth_inr": curr_net - prev_net,
            "is_anomaly": is_anomaly
        })
        
    return {
        "entity_node_id": entity_node_id,
        "anomaly_detected": anomaly_detected,
        "max_yoy_growth_pct": round(max_yoy_growth, 2),
        "growth_timeline": timeline
    }
