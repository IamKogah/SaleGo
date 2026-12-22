import {spawnSync} from 'node:child_process';
import {join} from 'node:path';

// Fixed program only. Inputs travel over a private pipe, never in process arguments.
const program=String.raw`
$ErrorActionPreference = 'Stop'
if (-not [Console]::IsOutputRedirected) { exit 3 }
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$form = New-Object System.Windows.Forms.Form
$form.Text = 'SaleGo Empresas Beta | GitHub'
$form.ClientSize = New-Object System.Drawing.Size(500,370)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.Font = New-Object System.Drawing.Font('Segoe UI',10)
function Add-Caption($caption,$y) {
 $label = New-Object System.Windows.Forms.Label
 $label.SetBounds(22,$y,456,27)
 $label.Text = $caption
 $form.Controls.Add($label)
}
function Add-Field($y) {
 $field = New-Object System.Windows.Forms.TextBox
 $field.SetBounds(22,$y,456,28)
 $form.Controls.Add($field)
 return $field
}
Add-Caption '1. Client ID de GitHub' 18
$idBox = Add-Field 45
Add-Caption '2. ID del revisor (opcional, puedes dejarlo en blanco)' 88
$reviewBox = Add-Field 115
Add-Caption '3. Client secret de la misma OAuth App (oculto)' 158
$keyBox = Add-Field 185
$keyBox.UseSystemPasswordChar = $true
$message = New-Object System.Windows.Forms.Label
$message.SetBounds(22,232,456,62)
$message.Text = 'Usa Ctrl+V en cada campo. Al continuar se intentara publicar la beta privada sin pagos.'
$form.Controls.Add($message)
$cancel = New-Object System.Windows.Forms.Button
$cancel.Text = 'Cancelar'
$cancel.SetBounds(175,308,115,38)
$cancel.DialogResult = 'Cancel'
$form.CancelButton = $cancel
$form.Controls.Add($cancel)
$ok = New-Object System.Windows.Forms.Button
$ok.Text = 'Publicar beta privada'
$ok.SetBounds(300,308,178,38)
$form.Controls.Add($ok)
$ok.Add_Click({
 $message.ForeColor = [System.Drawing.Color]::DarkRed
 if ($idBox.Text.Trim() -notmatch '^[a-zA-Z0-9]{16,40}$' -or $idBox.Text.Trim() -match '^[a-f0-9]{40}$') {
  $message.Text = 'Revisa el Client ID. Copia solo el valor, sin etiquetas ni espacios.'
  return
 }
 if ($reviewBox.Text.Trim() -and ($reviewBox.Text.Trim() -notmatch '^[1-9][0-9]{0,15}$' -or $reviewBox.Text.Trim() -eq '367581084')) {
  $message.Text = 'Usa otro ID numerico de GitHub o deja el revisor en blanco.'
  return
 }
 if ($keyBox.Text.Trim() -notmatch '^[a-f0-9]{40}$') {
  $message.Text = 'Revisa el Client secret completo en el tercer campo.'
  return
 }
 $form.DialogResult = 'OK'
})
$form.Add_Shown({ $form.TopMost = $true; $form.BringToFront(); $form.Activate(); $form.TopMost = $false; $null = $idBox.Focus() })
try {
 if ($form.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { exit 2 }
 $values = @($idBox.Text.Trim(), $reviewBox.Text.Trim(), $keyBox.Text.Trim())
 [Console]::Out.Write((ConvertTo-Json -InputObject $values -Compress))
} finally {
 $keyBox.Clear()
 $form.Dispose()
}
`;
export function windowsInput(run=spawnSync){
 const executable=join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
 const result=run(executable,['-NoLogo','-NoProfile','-STA','-Command',program],
  {encoding:'utf8',windowsHide:false,stdio:['ignore','pipe','pipe']});
 if(result.status===2)throw Error('Publicación cancelada.');
 if(result.status!==0)throw Error('No se pudo abrir la ventana de Windows. Comprueba que Windows PowerShell esté disponible.');
 let values;
 try{values=JSON.parse(result.stdout)}catch{}
 if(!Array.isArray(values)||values.length!==3||!values.every(v=>typeof v==='string'))
  throw Error('No se recibieron los tres campos. Publicación cancelada.');
 return async()=>values.shift()||'';
}
