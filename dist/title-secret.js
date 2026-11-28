export function deskSecretVisible(rows,positions,secret){return rows.every(row=>{const point=positions.get(row.id);return point&&Math.hypot(point.x-row.x,point.y-row.y)>=secret.clearDistance;});}
