<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *'); // Allow requests from any origin

$action = $_GET['action'] ?? '';
$stateFile = 'state.json';
$commandsFile = 'commands.json';

// Initialize files if they don't exist
if (!file_exists($stateFile)) {
    file_put_contents($stateFile, json_encode(["status" => "offline", "trains" => [], "last_update" => 0]));
}
if (!file_exists($commandsFile)) {
    file_put_contents($commandsFile, json_encode([]));
}

switch ($action) {
    case 'get_state':
        // Browser calls this to get latest trains data
        echo file_get_contents($stateFile);
        break;

    case 'update_state':
        // Garry's Mod server calls this to push new train data
        // Priority to $_POST['data'] because GMod http.Post sends application/x-www-form-urlencoded
        $data = '';
        if (isset($_POST['data'])) {
            $data = $_POST['data'];
        } else {
            $data = file_get_contents('php://input');
        }

        if (!empty($data)) {
            $parsed = json_decode($data, true);
            if ($parsed !== null) {
                // Add server timestamp to check for timeouts
                $parsed['last_update'] = time();
                file_put_contents($stateFile, json_encode($parsed, JSON_UNESCAPED_UNICODE));
                echo json_encode(['success' => true]);
            } else {
                echo json_encode(['error' => 'Invalid JSON']);
            }
        } else {
            echo json_encode(['error' => 'No data received']);
        }
        break;

    case 'get_commands':
        // Garry's Mod server calls this to see if there are pending commands
        // We read it, print it, and immediately clear the queue so we don't execute commands twice
        $content = file_get_contents($commandsFile);
        echo $content;
        
        // Clear commands queue
        file_put_contents($commandsFile, json_encode([]));
        break;

    case 'add_command':
        // Web UI calls this to send commands (spawn, stop, intervals, etc.)
        $data = file_get_contents('php://input');
        if (!empty($data)) {
            $parsed = json_decode($data, true);
            if ($parsed !== null) {
                $current = json_decode(file_get_contents($commandsFile), true);
                if (!is_array($current)) $current = [];
                
                $current[] = $parsed;
                file_put_contents($commandsFile, json_encode($current, JSON_UNESCAPED_UNICODE));
                echo json_encode(['success' => true]);
            } else {
                echo json_encode(['error' => 'Invalid JSON']);
            }
        } else {
            echo json_encode(['error' => 'No data received']);
        }
        break;

    default:
        echo json_encode(['error' => 'Unknown action: ' . htmlspecialchars($action)]);
        break;
}
?>
