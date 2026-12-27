"""Builds monsters from start to end in Blender, without a window:
  Blender -b --factory-startup -noaudio --python art/build.py -- lodger [quick] [clips]
sculpt -> clean low mesh -> UV -> bake -> skeleton, weights -> actions -> art/blend/<name>.blend and .cache/monsters/<name>.raw
quick: no bake (for looking at shapes). clips: only the animation again, on the saved .blend.   Then: node tools/pack-monsters.mjs
"""
import bpy, sys, os, json, time, math, importlib
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path[:0] = [HERE, os.path.join(HERE, 'creatures')]; sys.dont_write_bytecode = True
import clay, motion
from mathutils import Matrix, Quaternion
args = sys.argv[sys.argv.index('--') + 1:]; quick = 'quick' in args; only_clips = 'clips' in args; names = [a for a in args if a not in ('quick', 'clips')]
C = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0]], float)  # game to Blender and back (its own inverse)
toB = lambda v: np.asarray(v, float) @ C.T
SIZE = 1024; FACE = {}
os.makedirs(f'{HERE}/blend', exist_ok=True); os.makedirs(f'{ROOT}/.cache/monsters', exist_ok=True)

def new_mesh(name, v, f, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(toB(v).tolist(), [], [tuple(int(i) for i in q) for q in f]); me.validate(); me.update()
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob
def verts(me): a = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', a); return (a.reshape(-1, 3) @ C.T).astype(np.float32)
def norms(me): a = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('normal', a); return (a.reshape(-1, 3) @ C.T).astype(np.float32)
def select(*obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[-1]
def modify(ob, kind, **kw):
    m = ob.modifiers.new('m', kind)
    for k, v in kw.items(): setattr(m, k, v)
    select(ob); bpy.ops.object.modifier_apply(modifier=m.name)

def sculpt(c, parts, label):
    """High mesh: surface of the soft parts, finer where the zones are, then worked with the small tools."""
    v, f = c.surface(parts); ob = new_mesh(label, v, f); me = ob.data
    import bmesh
    for at, r in c.zones:
        bm = bmesh.new(); bm.from_mesh(me); a = np.array(toB(at)); es = [e for e in bm.edges if np.linalg.norm(np.array(e.verts[0].co) - a) < r and np.linalg.norm(np.array(e.verts[1].co) - a) < r]
        if es: bmesh.ops.subdivide_edges(bm, edges=es, cuts=1, use_grid_fill=True)
        bm.to_mesh(me); bm.free()
    q = verts(me); q = c.snap(q, parts); names_ = [b[0] for b in c.bones]
    col, wet, bump, W = c.feel(q, parts, names_); n = c.grad(q, parts)
    out = q + n * bump[:, None]; me.vertices.foreach_set('co', toB(out).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update()
    cav = np.clip(0.5 + bump * 45, 0, 1); a = me.color_attributes.new('cav', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.stack([cav, cav, cav, np.ones_like(cav)], 1).astype(np.float32).ravel()); return ob

def low_mesh(c, high, parts, hard, target, label):
    """Clean game mesh: the high one brought down with more kept in the face and hands, joined with the hard parts."""
    lo = high.copy(); lo.data = high.data.copy(); lo.name = label; bpy.context.scene.collection.objects.link(lo); hard_tris = sum(len(p) - 2 for h in hard for p in h['f']); want = max(int(target * .5), target - hard_tris)
    q = verts(lo.data); keep = np.zeros(len(q))
    for at, r, k in c.keep: keep = np.maximum(keep, k * np.clip(1.6 - np.linalg.norm(q - at, axis=1) / r, 0, 1))
    g = lo.vertex_groups.new(name='keep')
    for lv in np.unique(np.round(keep, 1)): g.add(np.flatnonzero(np.round(keep, 1) == lv).tolist(), float(1 - lv * 0.6), 'REPLACE')
    modify(lo, 'TRIANGULATE'); tris = len(lo.data.polygons); modify(lo, 'DECIMATE', ratio=min(1, 60000 / tris)); 
    m = lo.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, want / len(lo.data.polygons)); m.vertex_group = 'keep'; m.vertex_group_factor = 1.0; select(lo); bpy.ops.object.modifier_apply(modifier='d')
    q = verts(lo.data); names_ = [b[0] for b in c.bones]; col, wet, _, W = c.feel(q, parts, names_); n = c.grad(q, parts, 0.004); light = c.open_(q, n, parts)
    F = [tuple(p.vertices) for p in lo.data.polygons]; V = [q]; cols, wets, Ws, Ls = [col], [wet], [W], [light]; soft = len(q); at = soft
    for h in hard:
        v = h['v']; V.append(v); F += [tuple(at + i for i in p) for p in h['f']]; k = len(v); w = np.zeros((k, len(names_)), np.float32)
        if isinstance(h['bone'], list):
            for i, b in enumerate(h['bone']): 
                for bb, x in (b.items() if isinstance(b, dict) else [(b, 1)]): w[i, names_.index(bb)] = x
        elif h['bone'] == '*': w = c.feel(v, parts, names_)[3]
        else: w[:, names_.index(h['bone'])] = 1
        col_ = h['col']; cc = np.array([clay.rgb(x) for x in col_]) if isinstance(col_, list) else np.repeat(clay.rgb(col_[0] if isinstance(col_, tuple) else col_)[None], k, 0)
        if isinstance(col_, tuple): t = np.linspace(0, 1, k)[:, None]; cc = clay.rgb(col_[0]) * (1 - t) + clay.rgb(col_[1]) * t
        mid = v.mean(0); out = v - mid; out /= np.maximum(1e-6, np.linalg.norm(out, axis=1))[:, None]; cols.append(cc); wets.append(np.full(k, h['wet'], np.float32)); Ws.append(w); Ls.append(0.35 + 0.65 * np.clip(c.field(v + out * 0.03, parts) / 0.03 + 0.4, 0, 1)); at += k
    bpy.data.objects.remove(lo); ob = new_mesh(label, np.concatenate(V), F); FACE[label] = c.grad(V[0], parts, 0.004)
    W = np.concatenate(Ws); s = W.sum(1); bad = np.flatnonzero(s < 1e-6)
    if len(bad): print('  no bone for', len(bad), 'points'); W[bad, 0] = 1; s = W.sum(1)
    W /= s[:, None]; four = np.sort(W, 1)[:, -4][:, None] if W.shape[1] > 4 else 0; W = np.where(W >= four, W, 0); W[W < 0.02] = 0; W /= W.sum(1)[:, None]
    for i, b in enumerate(names_):
        g = ob.vertex_groups.new(name=b)
        for j in np.flatnonzero(W[:, i]): g.add([int(j)], float(W[j, i]), 'REPLACE')
    L = np.concatenate(Ls); mott = 1 + clay.fbm(np.concatenate(V), 13) * 0.28; rgb = np.clip(np.concatenate(cols) * ((0.2 + 0.8 * L) * mott)[:, None], 0, 1)
    a = ob.data.color_attributes.new('skin', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([rgb, np.concatenate(wets)[:, None]], 1).astype(np.float32).ravel()); return ob, soft

def unwrap(ob):
    select(ob); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=0.0025, area_weight=0.6); bpy.ops.object.mode_set(mode='OBJECT')
    me = ob.data; g = FACE[ob.name]; n = norms(me); k = len(g); P = np.empty(len(me.polygons) * 3); me.polygons.foreach_get('normal', P); P = P.reshape(-1, 3) @ C.T; flip = [f.index for f in me.polygons if f.vertices[0] < k and P[f.index] @ g[list(f.vertices)].sum(0) < 0]
    if flip: print('  turned', len(flip)); import bmesh; bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.reverse_faces(bm, faces=[bm.faces[i] for i in flip]); bm.to_mesh(me); bm.free()
    n = norms(me); n[:k] = g; me.normals_split_custom_set_from_vertices(toB(n).tolist())

def bake(high, low, hard_ob, path):
    """The high mesh's relief onto the low one: a normal map, with how deep it is in blue."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1; sc.render.threads_mode = 'FIXED'; sc.render.threads = 6
    def pic(name, col): im = bpy.data.images.new(name, SIZE, SIZE, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = col; return im
    nor, cav = pic('normal', (0.5, 0.5, 1, 1)), pic('cavity', (0.5, 0.5, 0.5, 1)); mat = bpy.data.materials.new('low'); mat.use_nodes = True; nt = mat.node_tree; node = nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active = node; low.data.materials.clear(); low.data.materials.append(mat)
    hm = bpy.data.materials.new('high'); hm.use_nodes = True; t = hm.node_tree; e = t.nodes.new('ShaderNodeEmission'); at = t.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'cav'; t.links.new(at.outputs['Color'], e.inputs['Color']); t.links.new(e.outputs[0], next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0])
    for o in (high, hard_ob):
        if o: o.data.materials.clear(); o.data.materials.append(hm)
    for im, kind in ((nor, 'NORMAL'), (cav, 'EMIT')):
        node.image = im; select(*(o for o in (high, hard_ob, low) if o)); bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=0.012, max_ray_distance=0.03, margin=6, use_clear=True, **({'normal_space': 'TANGENT'} if kind == 'NORMAL' else {}))
    n = np.empty(SIZE * SIZE * 4, np.float32); nor.pixels.foreach_get(n); k = np.empty_like(n); cav.pixels.foreach_get(k); n = n.reshape(-1, 4); k = k.reshape(-1, 4); n[:, 2] = k[:, 0]; n[:, 3] = 1
    out = np.clip(n[:, :3].reshape(SIZE, SIZE, 3)[::-1] * 255 + 0.5, 0, 255).astype(np.uint8)  # top row first
    out.tofile(path); return nor

def skeleton(c, low, name):
    arm = bpy.data.armatures.new(name); ob = bpy.data.objects.new(f'{name}-rig', arm); bpy.context.scene.collection.objects.link(ob); select(ob); bpy.ops.object.mode_set(mode='EDIT'); at = {b[0]: np.array(b[2]) for b in c.bones}
    for b, up, p, _ in c.bones:
        e = arm.edit_bones.new(b); kids = [at[k[0]] for k in c.bones if k[1] == b]; far = max(kids, key=lambda k: np.linalg.norm(k - at[b])) if kids else at[b] + (motion.unit(at[b] - at[up]) * 0.12 if up else np.array([0, 0.1, 0])); far = far if np.linalg.norm(far - at[b]) > 0.02 else at[b] + np.array([0, 0.05, 0]); e.head = toB(at[b]); e.tail = toB(far)
        if up: e.parent = arm.edit_bones[up]
    bpy.ops.object.mode_set(mode='OBJECT'); low.parent = ob; m = low.modifiers.new('rig', 'ARMATURE'); m.object = ob; return ob

def animate(rig, ob):
    """Every clip becomes an Action on the rig, so it can be opened and changed by hand."""
    ob.animation_data_create(); C3 = Matrix(C.tolist())
    for pb in ob.pose.bones: pb.rotation_mode = 'QUATERNION'
    rest = {b.name: b.matrix_local.to_3x3() for b in ob.data.bones}
    for name, c in rig.clips.items():
        old = bpy.data.actions.get(name)
        if old: bpy.data.actions.remove(old)
        act = bpy.data.actions.new(name); act.use_fake_user = True; act['step'] = c['step']; act['seconds'] = c['seconds']; act['loop'] = c['loop']; act['n'] = c['n']; ob.animation_data.action = act; fr = rig.frames(name); moved = {b for _, p in fr for b in p}; turned = {b for r, _ in fr for b in r}
        for i, (r, p) in enumerate(fr):
            for b in turned:
                R = rest[b]; q = r.get(b, np.array([0, 0, 0, 1.0])); M = C3 @ Quaternion((q[3], q[0], q[1], q[2])).to_matrix() @ C3.transposed(); ob.pose.bones[b].rotation_quaternion = (R.inverted() @ M @ R).to_quaternion(); ob.pose.bones[b].keyframe_insert('rotation_quaternion', frame=i)
            for b in moved: v = p.get(b, np.zeros(3)); ob.pose.bones[b].location = rest[b].inverted() @ (C3 @ Matrix.Identity(3) @ __import__('mathutils').Vector(v)); ob.pose.bones[b].keyframe_insert('location', frame=i)
        for pb in ob.pose.bones: pb.matrix_basis = Matrix.Identity(4)
    ob.animation_data.action = None

def read_clips(ob, bones):
    """Back out of the Actions, as they are now (also after somebody changed them)."""
    C3 = Matrix(C.tolist()); rest = {b.name: b.matrix_local.to_3x3() for b in ob.data.bones}; movers = set(); clips = []; data = []; sc = bpy.context.scene
    for act in bpy.data.actions:
        if 'n' not in act: continue
        for pb in ob.pose.bones: pb.matrix_basis = Matrix.Identity(4)
        ob.animation_data.action = act
        if len(act.slots): ob.animation_data.action_slot = act.slots[0]
        n = int(act['n']); Q = np.zeros((n, len(bones), 4)); P = np.zeros((n, len(bones), 3))
        for i in range(n):
            sc.frame_set(i)
            for j, b in enumerate(bones):
                pb = ob.pose.bones[b]; R = rest[b]; M = C3.transposed() @ (R @ pb.rotation_quaternion.to_matrix() @ R.inverted()) @ C3; q = M.to_quaternion(); q = np.array([q.x, q.y, q.z, q.w]); Q[i, j] = q if i == 0 or q @ Q[i - 1, j] >= 0 else -q; P[i, j] = list(C3.transposed() @ (R @ pb.location))
        movers |= {j for j in range(len(bones)) if np.abs(P[:, j]).max() > 1e-4}; clips.append(dict(name=act.name, n=n, seconds=float(act['seconds']), loop=bool(act['loop']), step=float(act['step']))); data.append((Q, P))
    ob.animation_data.action = None; movers = sorted(movers); return clips, movers, data

def corners(ob, bones):
    """Points as the graphics chip wants them: one for each different corner."""
    me = ob.data; me.calc_loop_triangles(); L = len(me.loops); vi = np.empty(L, int); me.loops.foreach_get('vertex_index', vi); no = np.empty(L * 3); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3) @ C.T; uv = np.zeros(L * 2)
    if me.uv_layers: me.uv_layers[0].uv.foreach_get('vector', uv)
    uv = uv.reshape(-1, 2); tri = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', tri); key = np.concatenate([vi[:, None], np.round(uv * 4096), np.round(no * 40)], 1).astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    v = verts(me)[vi[first]]; col = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes['skin'].data.foreach_get('color', col); col = col.reshape(-1, 4)[vi[first]]; I = np.zeros((len(me.vertices), 4), int); W = np.zeros((len(me.vertices), 4)); gi = {g.index: bones.index(g.name) for g in ob.vertex_groups if g.name in bones}
    for x in me.vertices:
        gs = sorted(((g.weight, gi[g.group]) for g in x.groups if g.group in gi), reverse=True)[:4]
        for k, (w, b) in enumerate(gs): I[x.index, k] = b; W[x.index, k] = w
    W /= np.maximum(1e-9, W.sum(1))[:, None]; return dict(pos=v.astype(np.float32), nor=no[first].astype(np.float32), uv=uv[first].astype(np.float32), col=col.astype(np.float32), skinI=I[vi[first]].astype(np.float32), skinW=W[vi[first]].astype(np.float32), index=inv[tri].astype(np.float32))

def write(name, c, layers, clips, movers, data):
    bones = [b[0] for b in c.bones]; head = dict(bones=[[b[0], b[1], *[round(x, 4) for x in b[2]]] for b in c.bones], springs={b[0]: b[3]['spring'] for b in c.bones if 'spring' in b[3]}, eyes=[[*[round(x, 4) for x in p], r] for p, r in c.eyes], how=getattr(c, 'how', {}), movers=movers, clips=clips, layers=[]); blob = []; at = 0
    def put(a): nonlocal at; b = np.ascontiguousarray(a, dtype=np.float32).tobytes(); blob.append(b); o = at; at += len(b); return [o, a.size]
    for lname, m in layers: head['layers'].append(dict(name=lname, **{k: put(v) for k, v in m.items()}))
    for cl, (Q, P) in zip(clips, data): cl['q'] = put(Q); cl['p'] = put(P[:, movers]) if movers else None
    js = json.dumps(head).encode(); js += b' ' * (-len(js) % 4)
    with open(f'{ROOT}/.cache/monsters/{name}.raw', 'wb') as f: f.write(len(js).to_bytes(4, 'little') + js + b''.join(blob))

for name in names:
    t0 = time.time(); mod = importlib.import_module(name); path = f'{HERE}/blend/{name}.blend'; c = mod.make(); bones = [b[0] for b in c.bones]; rig = motion.Rig(c.bones); mod.move(rig)
    if only_clips and os.path.exists(path): bpy.ops.wm.open_mainfile(filepath=path); ob = bpy.data.objects[f'{name}-rig']; lows = [(l, bpy.data.objects[l]) for l in ('body', 'wrap') if l in bpy.data.objects]
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True); lows = []; todo = [('body', c.parts, c.hard, getattr(c, 'tris', 12000))] + ([('wrap', c.wrap, c.wrap_hard, 2600)] if c.wrap else []); ob = None
        for label, parts, hard, tris in todo:
            hi = sculpt(c, parts, f'{label}-high'); lo, soft = low_mesh(c, hi, parts, hard, tris, label); unwrap(lo)
            if not quick and label == 'body':
                hv, hf, k = [], [], 0
                for h in hard: hv.append(h['v']); hf += [tuple(k + i for i in p) for p in h['f']]; k += len(h['v'])
                ho = new_mesh('hard-high', np.concatenate(hv), hf) if hv else None
                if ho: a = ho.data.color_attributes.new('cav', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.full(k * 4, 0.5, np.float32)); select(ho); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
                bake(hi, lo, ho, f'{ROOT}/.cache/monsters/{name}.nrm')
                if ho: bpy.data.objects.remove(ho)
            print(f'  {label}: high {len(hi.data.polygons)} faces, low {sum(len(p.vertices) - 2 for p in lo.data.polygons)} triangles, {time.time() - t0:.0f} s'); hi.hide_render = True; bpy.data.objects.remove(hi) if quick else hi.hide_set(True); lows.append((label, lo))
            if ob is None: ob = skeleton(c, lo, name)
            else: lo.parent = ob; m = lo.modifiers.new('rig', 'ARMATURE'); m.object = ob
    animate(rig, ob); clips, movers, data = read_clips(ob, bones); write(name, c, [(l, corners(o, bones)) for l, o in lows], clips, movers, data)
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True); print(f'{name}: {len(bones)} bones, {len(clips)} clips, {time.time() - t0:.0f} s')
