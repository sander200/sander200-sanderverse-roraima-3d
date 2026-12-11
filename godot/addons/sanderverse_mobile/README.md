# Sanderverse Mobile Graphics (módulo independiente)

## Cómo conectar (sin tocar código existente)

1. **AndroidGraphicsManager**
   - En el editor: Project → Project Settings → Autoload
   - Path: `res://addons/sanderverse_mobile/AndroidGraphicsManager.gd`
   - Name: `AndroidGraphics`
   - Enable
   - O bien: añade el script como nodo hijo de la raíz de Main.tscn

2. **Agua móvil**
   - Crea un nuevo MeshInstance3D (o usa el existente de agua)
   - Asigna el shader `res://shaders/canaima_water_mobile.gdshader`
   - Ajusta `flow_dir` según la dirección del río

3. **Follaje**
   - Marca los MultiMeshInstance3D de vegetación con el grupo `canaima_foliage`
   - El manager ajustará `visible_instance_count` automáticamente

Colores calibrados según paleta de la Orden de Producción (taninos #8C3812 / #1E0904).
