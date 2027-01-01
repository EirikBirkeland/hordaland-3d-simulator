// Use Bergen's filtered collision grid. The raw survey still contains trees
// removed by district artwork, parks and plaza clearance.
const wet = new Set(['-804.5,-312.5','-802.5,-312.5','-792.5,-308.5','-814.5,-306.5','-814.5,-302.5','-807.5,-289.5','-780.5,-284.5'])
export function regionalTrees(scene, treeData) {
    const records = new WeakMap()
    function record(forest, tree) {
        let rec = records.get(tree)
        if (rec) return rec
        const {x,z,height:h,ground,spruce:conifer,index} = tree
        const tint = forest.pick(conifer ? forest.spruce : forest.leaf,index)
        rec = {x,z,h,ground,conifer,tint,seed: Math.imul(index+1,2146121005)>>>0,
            width:conifer ? Math.max(tree.crown,h*.2) : tree.crown,
            setHidden(hidden) {
                if (!!tree.regionalHidden === hidden) return
                const tile = forest.tileList.find(t=>Math.abs(t.x-x)<=200 && Math.abs(t.z-z)<=200 &&
                    (conifer?t.spruces:t.leafy).includes(tree))
                if (!tile) return
                const i = (conifer ? tile.spruces : tile.leafy).indexOf(tree)
                const batch = conifer && tile.leafy.length ? 1 : 0
                const trunk = tile.near[tile.near.length-1]
                const stems = trunk.instanceMatrix.array
                let stem = 0
                while (stem < trunk.count && (stems[stem*16+12]!==x || stems[stem*16+14]!==z)) stem++
                if (stem===trunk.count) return
                tree.regionalHidden=hidden
                function toggle(mesh, slot) {
                    if (slot<0) return
                    const attr=mesh.instanceMatrix
                    attr.array[slot*16+13]+=hidden ? -5000 : 5000
                    attr.needsUpdate=true
                }
                toggle(trunk,stem)
                toggle(tile.near[batch],i)
                toggle(tile.far[batch],i)
                // Spray leaves and limbs share one attribute. Its order changes
                // each time the city rebuilds the moving canopy.
                const spray=conifer?forest.sprayS:forest.sprayL
                if(spray)toggle(spray.leaves,spray.trees.indexOf(tree))
            }
        }
        records.set(tree,rec)
        return rec
    }
    return function lookup(x,z,range) {
        const forest=scene.userData.bergenForest
        if(!forest || !Number.isFinite(x+z+range))return []
        const {cell,grid,key}=forest, result=[]
        for(let a=Math.floor((x-range)/cell);a<=Math.floor((x+range)/cell);a++)
            for(let b=Math.floor((z-range)/cell);b<=Math.floor((z+range)/cell);b++){
                const trees=grid.get(key(a,b))
                if(!trees)continue
                for(const tree of trees){
                    if((tree.x-x)**2+(tree.z-z)**2>range**2)continue
                    if(tree.x>=-815 && tree.x<=-780 && wet.has(tree.x+','+tree.z))continue
                    result.push(record(forest,tree))
                }
            }
        return result
    }
}
